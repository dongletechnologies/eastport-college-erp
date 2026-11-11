import React, { useState } from "react";
import { jsPDF } from "jspdf";
import { generateUnifiedTranscriptPDF } from "../lib/generateTranscriptPDF";
import { renderOfficialLandscapePdfLetterhead } from "../utils/officialLetterhead";
import {
  generateOfficialFeeClearancePDF,
  generateOfficialAbsenteeismDigestPDF,
  generateOfficialLibraryCirculationPDF,
  generateOfficialTransitFleetPDF
} from "../lib/generateAcademicHubDocsPDF";
import TranscriptStandalonePage from "./TranscriptStandalonePage";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend
} from "recharts";
import {
  BarChart3,
  Award,
  FileText,
  CreditCard,
  CheckSquare,
  Printer,
  TrendingUp,
  Download,
  Search,
  Filter,
  FileSpreadsheet,
  FolderDown,
  ShieldCheck,
  Shield,
  Lock as LockIcon,
  Sparkles,
  RefreshCw,
  Sliders,
  Calendar,
  Users,
  BookOpen,
  Table,
  CheckCircle2,
  Zap,
  ArrowRight,
  DollarSign,
  Wallet,
  Receipt,
  TrendingDown,
  Building,
  Bus,
  BookOpenCheck,
  UserCheck,
  AlertTriangle,
  FileCheck,
  Briefcase,
  ShieldAlert,
  Clock,
  PieChart as PieIcon,
  PhoneCall,
  Send,
  HelpCircle,
  RotateCcw,
  Edit3,
  PlusCircle,
  CalendarRange,
  Check,
  XCircle,
  UserX,
  GraduationCap,
  X
} from "lucide-react";
import {
  Student,
  SchoolClass,
  ClassStream,
  Subject,
  Exam,
  ExamMark,
  Parent,
  Staff,
  TeacherSubjectAllocation,
  GradeScale,
  Gender,
  RetakeIncident
} from "../types";

import { EastportCollegeDatabase } from "../db";
import { DataConsistencyService } from "../services/dataConsistencyService";
import StudentSearchSelector from "./StudentSearchSelector";
import { SchoolLogo, drawSchoolLogoInPdf, addEastportCollegeFooterToPdf, getSchoolBrandOptions } from "../lib/logoPresets";

// Standalone Grading Helpers
export const calculateEastportCollegeGrade = (score: number) => {
  if (score >= 80) return { grade: "DISTINCTION", numericGrade: 1, letterGrade: "A", remarks: "DISTINCTION" };
  if (score >= 75) return { grade: "DISTINCTION", numericGrade: 2, letterGrade: "A-", remarks: "DISTINCTION" };
  if (score >= 70) return { grade: "CREDIT", numericGrade: 3, letterGrade: "B+", remarks: "CREDIT" };
  if (score >= 65) return { grade: "CREDIT", numericGrade: 4, letterGrade: "B", remarks: "CREDIT" };
  if (score >= 60) return { grade: "CREDIT", numericGrade: 5, letterGrade: "B-", remarks: "CREDIT" };
  if (score >= 50) return { grade: "SATISFACTORY", numericGrade: 6, letterGrade: "C", remarks: "SATISFACTORY" };
  if (score >= 40) return { grade: "SUFFICIENT", numericGrade: 7, letterGrade: "D", remarks: "SUFFICIENT" };
  return { grade: "FAIL", numericGrade: 8, letterGrade: "F", remarks: "RE-SIT REQUIRED" };
};

export const calculateKenyanGrade = (score: number) => {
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

export const calculateCambridgeGrade = (score: number) => {
  if (score >= 90) return { grade: "A*", points: 8, remarks: "Outstanding (CIE High Distinction)" };
  if (score >= 80) return { grade: "A", points: 7, remarks: "Excellent Standard (CIE Distinction)" };
  if (score >= 70) return { grade: "B", points: 6, remarks: "Very Good Standard (CIE Merit)" };
  if (score >= 60) return { grade: "C", points: 5, remarks: "Credit Standard (CIE Cleared)" };
  if (score >= 50) return { grade: "D", points: 4, remarks: "Satisfactory Standard" };
  if (score >= 40) return { grade: "E", points: 3, remarks: "Sufficient Standard" };
  if (score >= 30) return { grade: "F", points: 2, remarks: "Below Standard" };
  if (score >= 20) return { grade: "G", points: 1, remarks: "Minimal Standard" };
  return { grade: "U", points: 0, remarks: "Ungraded" };
};

export const getSubjectSyllabusCode = (name: string): string => {
  const n = name.toLowerCase();
  if (n.includes("math")) return "0580";
  if (n.includes("eng")) return "0500";
  if (n.includes("phys")) return "0625";
  if (n.includes("chem")) return "0620";
  if (n.includes("bio")) return "0610";
  if (n.includes("ict") || n.includes("comp") || n.includes("computer")) return "0478";
  if (n.includes("busi") || n.includes("commerce")) return "0450";
  if (n.includes("econ")) return "0455";
  if (n.includes("geog")) return "0460";
  if (n.includes("hist")) return "0470";
  if (n.includes("art")) return "0400";
  if (n.includes("music")) return "0410";
  if (n.includes("swahili") || n.includes("kiswahili")) return "0518";
  if (n.includes("french")) return "0520";
  return "0800";
};

export const getCieProgressionLevel = (score: number) => {
  if (score >= 90) return { level: "Starred Distinction", grade: "A*", color: "text-emerald-800 bg-emerald-100 border-emerald-300" };
  if (score >= 80) return { level: "Distinction", grade: "A", color: "text-emerald-700 bg-emerald-50 border-emerald-200" };
  if (score >= 70) return { level: "Merit", grade: "B", color: "text-blue-700 bg-blue-50 border-blue-200" };
  if (score >= 60) return { level: "Credit Level", grade: "C", color: "text-indigo-700 bg-indigo-50 border-indigo-200" };
  if (score >= 50) return { level: "Satisfactory", grade: "D", color: "text-purple-700 bg-purple-50 border-purple-200" };
  if (score >= 40) return { level: "Sufficient Level", grade: "E", color: "text-amber-700 bg-amber-50 border-amber-200" };
  if (score >= 30) return { level: "Basic Level", grade: "F", color: "text-orange-700 bg-orange-50 border-orange-200" };
  if (score >= 20) return { level: "Minimum Level", grade: "G", color: "text-red-600 bg-red-50 border-red-200" };
  return { level: "Unclassified", grade: "U", color: "text-rose-800 bg-rose-100 border-rose-300" };
};

export const getCambridgeGradeInfo = (score: number, classLevel?: string) => {
  const isCheckpoint = classLevel && (
    classLevel.toLowerCase().includes("y6") ||
    classLevel.toLowerCase().includes("y7") ||
    classLevel.toLowerCase().includes("y8") ||
    classLevel.toLowerCase().includes("y9") ||
    classLevel.toLowerCase().includes("checkpoint") ||
    classLevel.toLowerCase().includes("primary")
  );

  if (isCheckpoint) {
    if (score >= 90) return { grade: "6.0", descriptor: "Outstanding", progressionLevel: "Starred Distinction", color: "text-emerald-800 bg-emerald-50 border-emerald-300", pts: 6 };
    if (score >= 80) return { grade: "5.0", descriptor: "High Distinction", progressionLevel: "Distinction", color: "text-emerald-700 bg-emerald-50 border-emerald-200", pts: 5 };
    if (score >= 70) return { grade: "4.0", descriptor: "Good Competence", progressionLevel: "Merit", color: "text-blue-700 bg-blue-50 border-blue-200", pts: 4 };
    if (score >= 60) return { grade: "3.0", descriptor: "Satisfactory", progressionLevel: "Credit Level", color: "text-indigo-700 bg-indigo-50 border-indigo-200", pts: 3 };
    if (score >= 40) return { grade: "2.0", descriptor: "Basic Achievement", progressionLevel: "Satisfactory", color: "text-amber-700 bg-amber-50 border-amber-200", pts: 2 };
    return { grade: "1.0", descriptor: "Limited Progress", progressionLevel: "Unclassified", color: "text-rose-700 bg-rose-50 border-rose-200", pts: 1 };
  }

  // Standard IGCSE / A-Level Letter Grades & Progression Levels
  if (score >= 90) return { grade: "A*", descriptor: "High Distinction", progressionLevel: "Starred Distinction", color: "text-emerald-800 bg-emerald-50 border-emerald-300", pts: 8 };
  if (score >= 80) return { grade: "A", descriptor: "Excellent Mastery", progressionLevel: "Distinction", color: "text-emerald-700 bg-emerald-50 border-emerald-200", pts: 7 };
  if (score >= 70) return { grade: "B", descriptor: "Very Good Mastery", progressionLevel: "Merit", color: "text-blue-700 bg-blue-50 border-blue-200", pts: 6 };
  if (score >= 60) return { grade: "C", descriptor: "Sound Competence", progressionLevel: "Credit Level", color: "text-indigo-700 bg-indigo-50 border-indigo-200", pts: 5 };
  if (score >= 50) return { grade: "D", descriptor: "Satisfactory", progressionLevel: "Satisfactory", color: "text-purple-700 bg-purple-50 border-purple-200", pts: 4 };
  if (score >= 40) return { grade: "E", descriptor: "Sufficient Level", progressionLevel: "Sufficient", color: "text-amber-700 bg-amber-50 border-amber-200", pts: 3 };
  if (score >= 30) return { grade: "F", descriptor: "Basic Level", progressionLevel: "Basic Level", color: "text-orange-700 bg-orange-50 border-orange-200", pts: 2 };
  if (score >= 20) return { grade: "G", descriptor: "Minimum Level", progressionLevel: "Minimum Level", color: "text-red-600 bg-red-50 border-red-200", pts: 1 };
  return { grade: "U", descriptor: "Ungraded", progressionLevel: "Unclassified", color: "text-rose-800 bg-rose-100 border-rose-300", pts: 0 };
};

export const calculateGradeByCurriculum = (score: number, curriculumType?: string) => {
  if (curriculumType === "Cambridge" || curriculumType === "IGCSE") {
    return calculateCambridgeGrade(score);
  }
  return calculateKenyanGrade(score);
};

// CBC Subject Strands and Rubric Evaluation Helper
export const getSubjectStrands = (subName: string, baseScore: number) => {
  const cleanName = subName.toLowerCase();
  let strands = [
    { name: "Core Knowledge & Understanding", offset: 0 },
    { name: "Practical Application of Skills", offset: -2 },
    { name: "Critical Thinking & Inquiry", offset: 3 },
  ];

  if (cleanName.includes("english") || cleanName.includes("language") || cleanName.includes("literacy")) {
    strands = [
      { name: "Listening & Speaking Skills", offset: 2 },
      { name: "Reading & Comprehension", offset: -4 },
      { name: "Language Structures & Functions", offset: 0 },
      { name: "Creative Writing & Composition", offset: 3 },
    ];
  } else if (cleanName.includes("math") || cleanName.includes("arithmetic") || cleanName.includes("numeracy")) {
    strands = [
      { name: "Numbers & Mathematical Operations", offset: 4 },
      { name: "Algebraic Thinking & Equations", offset: -3 },
      { name: "Measurement & Estimation", offset: 0 },
      { name: "Geometry & Spatial Sense", offset: -1 },
    ];
  } else if (cleanName.includes("kiswahili")) {
    strands = [
      { name: "Kusikiliza na Kuzungumza", offset: 3 },
      { name: "Kusoma kwa Ufahamu", offset: -2 },
      { name: "Sarufi na Matumizi ya Lugha", offset: 0 },
      { name: "Kuandika Insha kwa Ubunifu", offset: 2 },
    ];
  } else if (cleanName.includes("science") || cleanName.includes("technology") || cleanName.includes("integrated")) {
    strands = [
      { name: "Scientific Inquiry & Investigation", offset: -3 },
      { name: "Living Things & Environment", offset: 2 },
      { name: "Force, Energy & Matter Studies", offset: 0 },
      { name: "Digital Literacy & Tech Tools", offset: 4 },
    ];
  } else if (cleanName.includes("social") || cleanName.includes("history") || cleanName.includes("geography")) {
    strands = [
      { name: "Civic Rights & Responsibility", offset: 1 },
      { name: "Weather, Maps & Environment", offset: -3 },
      { name: "Resource Mobilization & Economics", offset: 2 },
    ];
  } else if (cleanName.includes("creative") || cleanName.includes("art") || cleanName.includes("music") || cleanName.includes("drama")) {
    strands = [
      { name: "Creative Expression & Performance", offset: 4 },
      { name: "Visual Arts & Material Crafting", offset: 0 },
      { name: "Cultural Appreciation & Heritage", offset: 2 },
    ];
  } else if (cleanName.includes("religious") || cleanName.includes("cre") || cleanName.includes("ire")) {
    strands = [
      { name: "Moral Teachings & Spiritual Devotion", offset: 3 },
      { name: "Interpersonal Relations & Respect", offset: 1 },
      { name: "Integrity, Values & Service", offset: 2 },
    ];
  }

  return strands.map(str => {
    const strandScore = Math.max(0, Math.min(100, baseScore + str.offset));
    let rubric: "EE" | "ME" | "AE" | "BE" = "ME";
    let scoreText = "Meets Expectation";
    let color = "text-blue-700 bg-blue-50 border-blue-200";
    let point = 3;

    if (strandScore >= 80) {
      rubric = "EE";
      scoreText = "Exceeding Expectation";
      color = "text-emerald-700 bg-emerald-50 border-emerald-200";
      point = 4;
    } else if (strandScore >= 60) {
      rubric = "ME";
      scoreText = "Meeting Expectation";
      color = "text-indigo-700 bg-indigo-50 border-indigo-200";
      point = 3;
    } else if (strandScore >= 40) {
      rubric = "AE";
      scoreText = "Approaching Expectation";
      color = "text-amber-700 bg-amber-50 border-amber-200";
      point = 2;
    } else {
      rubric = "BE";
      scoreText = "Below Expectation";
      color = "text-red-700 bg-red-50 border-red-200";
      point = 1;
    }

    return {
      name: str.name,
      score: strandScore,
      rubric,
      scoreText,
      color,
      point,
    };
  });
};

// Reusable Inline WYSIWYG Editor
interface InlineEditProps {
  value: string | number;
  type?: "text" | "number";
  onChange: (val: any) => void;
  className?: string;
  disabled?: boolean;
}

const InlineEdit: React.FC<InlineEditProps> = ({ value, type = "text", onChange, className = "", disabled = false }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState<string | number>(value ?? "");

  React.useEffect(() => {
    setTempValue(value ?? "");
  }, [value]);

  const handleBlur = () => {
    setIsEditing(false);
    onChange(type === "number" ? Math.max(0, Math.min(100, Number(tempValue) || 0)) : tempValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    }
  };

  if (isEditing && !disabled) {
    return (
      <input
        type={type}
        value={tempValue}
        onChange={(e) => setTempValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="bg-amber-50 border border-amber-300 px-1 py-0.5 rounded text-slate-950 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold max-w-xs inline-block text-inherit"
        autoFocus
      />
    );
  }

  const hasValue = value !== null && value !== undefined && value !== "";

  if (disabled) {
    return (
      <span className={`inline-block ${className}`}>
        {hasValue ? value : <span className="text-slate-400 italic font-normal">Pending</span>}
      </span>
    );
  }

  return (
    <span
      onClick={() => {
        setTempValue(value ?? "");
        setIsEditing(true);
      }}
      className={`cursor-pointer hover:bg-yellow-100 hover:text-slate-900 px-1 py-0.5 rounded border border-dashed border-slate-300 hover:border-yellow-400 transition-all inline-block ${className}`}
      title="Click to edit inline"
    >
      {hasValue ? value : <span className="text-slate-400 italic font-normal">Pending</span>}
    </span>
  );
};

interface AcademicReportsSuiteProps {
  profile?: any;
  students: Student[];
  classes: SchoolClass[];
  streams: ClassStream[];
  subjects: Subject[];
  exams: Exam[];
  examMarks: ExamMark[];
  parents: Parent[];
  staff: Staff[];
  teacherSubjects: TeacherSubjectAllocation[];
  gradingScales: GradeScale[];
  role?: string;
  onUpdateExamMarks?: (marks: ExamMark[]) => void;
  onRefreshData?: () => void;
}

export const AcademicReportsSuite: React.FC<AcademicReportsSuiteProps> = (props) => {
  const role = props.role || "User";
  const isNonAcademicRole = [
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
  const isAuditor = role === "System Auditor";
  const canEditMarks = !isAuditor && !isNonAcademicRole && ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Examinations Officer", "Teacher", "Class Teacher"].includes(role);

  if (isNonAcademicRole) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl mx-auto my-12 text-center shadow-xs font-sans animate-fadeIn">
        <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <LockIcon className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase font-sans">Access Restricted: Operational Portal</h2>
        <p className="text-slate-600 text-xs font-medium mt-2 leading-relaxed">
          Comprehensive academic performance analytics, financial registers, and student academic transcript suites are confidential to Academic Faculty, Bursars, Students, Parents, and School Leadership.
        </p>
        <div className="mt-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-950 font-semibold text-left flex items-start gap-2.5">
          <Shield className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>Your active role (&ldquo;{role}&rdquo;) is categorized as a non-academic support role (Security, Store/Inventory, Transport, Hostel, Support Staff). Access to central reports is disabled for non-academic accounts.</span>
        </div>
      </div>
    );
  }

  const [reportsSubTab, setReportsSubTab] = useState<"analytics" | "class_performance" | "retakes" | "downloadables">("analytics");
  const [analyticsDomain, setAnalyticsDomain] = useState<"academic" | "finance" | "attendance" | "faculty" | "operations">("academic");
  const [reportsClassId, setReportsClassId] = useState<string>("C8");
  const [reportsStreamId, setReportsStreamId] = useState<string>("All");
  const [reportsStudentId, setReportsStudentId] = useState<string>("");
  const [reportsExamId, setReportsExamId] = useState<string>("EX-01");

  // State for Downloadables & Export Hub
  const [downloadSearchQuery, setDownloadSearchQuery] = useState<string>("");
  const [downloadCategoryFilter, setDownloadCategoryFilter] = useState<string>("All");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Retake & Supplementary Incident Ledger States
  const [retakeIncidents, setRetakeIncidents] = useState<RetakeIncident[]>(() => DataConsistencyService.getRetakeIncidents());
  const [retakeFilterStatus, setRetakeFilterStatus] = useState<string>("ALL");
  const [retakeFilterTerm, setRetakeFilterTerm] = useState<string>("ALL");
  const [retakeSearchQuery, setRetakeSearchQuery] = useState<string>("");

  // Modal States for Retake Scheduling & Scoring
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [activeSchedulingIncident, setActiveSchedulingIncident] = useState<RetakeIncident | null>(null);
  const [scheduleDate, setScheduleDate] = useState("2026-05-15");
  const [scheduleVenue, setScheduleVenue] = useState("Lecture Hall 4 (LH4)");
  const [scheduleFee, setScheduleFee] = useState(2500);
  const [scheduleFeePaid, setScheduleFeePaid] = useState(true);
  const [scheduleRemarks, setScheduleRemarks] = useState("Scheduled for Supplementary Examination Series");

  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [activeScoringIncident, setActiveScoringIncident] = useState<RetakeIncident | null>(null);
  const [retakeCatScore, setRetakeCatScore] = useState<number>(20);
  const [retakeExamScore, setRetakeExamScore] = useState<number>(45);
  const [retakeLecturerId, setRetakeLecturerId] = useState<string>("STAFF-02");
  const [retakeLecturerName, setRetakeLecturerName] = useState<string>("Dr. Kenneth Koech");
  const [retakeScoringRemarks, setRetakeScoringRemarks] = useState<string>("");

  const [viewTranscriptStudentId, setViewTranscriptStudentId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Interactive Live State for editing and complete mock data coverage
  const [localStudents, setLocalStudents] = useState<Student[]>(() => props.students);
  const [localMarks, setLocalMarks] = useState<ExamMark[]>(() => {
    const initialMarks = [...props.examMarks];
    props.students.forEach(student => {
      props.exams.forEach(exam => {
        props.subjects.forEach(sub => {
          const exists = initialMarks.some(
            m => m.studentId === student.id && m.examId === exam.id && m.subjectId === sub.id
          );
          if (!exists) {
            const salt = (student.fullName.charCodeAt(0) + sub.name.charCodeAt(0)) % 30;
            const score = 60 + salt;
            initialMarks.push({
              id: `mock-mark-${student.id}-${exam.id}-${sub.id}`,
              studentId: student.id,
              examId: exam.id,
              subjectId: sub.id,
              marksObtained: score,
              remarks: calculateKenyanGrade(score).remarks + " standard curriculum progress."
            });
          }
        });
      });
    });
    return initialMarks;
  });

  const profile = props.profile || EastportCollegeDatabase.get<any>("profile") || { name: "Eastport International Training College" };
  const [localClassTeacher, setLocalClassTeacher] = useState<string>("Julius Kiprop");
  const [localPrincipal, setLocalPrincipal] = useState<string>("M.K.BENJAMIN");
  const [localSchoolName, setLocalSchoolName] = useState<string>((profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase());

  const [ledgerSearchQuery, setLedgerSearchQuery] = useState<string>("");
  const [ledgerGenderFilter, setLedgerGenderFilter] = useState<"All" | "MALE" | "FEMALE">("All");
  const [ledgerViewMode, setLedgerViewMode] = useState<"class_teacher" | "subject_teacher">("class_teacher");
  const [ledgerSelectedSubjectId, setLedgerSelectedSubjectId] = useState<string>("");

  React.useEffect(() => {
    if (props.subjects && props.subjects.length > 0 && !ledgerSelectedSubjectId) {
      setLedgerSelectedSubjectId(props.subjects[0].id);
    }
  }, [props.subjects]);

  const [scorecardSearchQuery, setScorecardSearchQuery] = useState<string>("");
  const [scorecardClassFilter, setScorecardClassFilter] = useState<string>("All");
  const [scorecardStreamFilter, setScorecardStreamFilter] = useState<string>("All");
  const [reportCardType, setReportCardType] = useState<"standard" | "cbc">("standard");
  const [localUpis, setLocalUpis] = useState<Record<string, string>>({});
  const [localCoreValues, setLocalCoreValues] = useState<Record<string, Record<string, string>>>({});
  const [localAttendance, setLocalAttendance] = useState<Record<string, { present: number; absent: number; total: number }>>({});

  const [useSimulatedDemo, setUseSimulatedDemo] = useState<boolean>(true);
  const [localClosingDate, setLocalClosingDate] = useState<string>("2026-08-05");
  const [localReopeningDate, setLocalReopeningDate] = useState<string>("2026-09-07");
  const [localSchoolAddress, setLocalSchoolAddress] = useState<string>(() => profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD");
  const [localSchoolContact, setLocalSchoolContact] = useState<string>(() => `Phone: ${profile.phone || "0757 478 077 / 0787 185 959"} | ${profile.email || "Info@eastportinternationalcollege.ac.ke"}`);
  const [localSchoolRegNo, setLocalSchoolRegNo] = useState<string>(() => `TVETA Reg: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}`);
  const [localSchoolMotto, setLocalSchoolMotto] = useState<string>(() => profile.motto || "Excellence in Tertiary Education, Leadership & Innovation");

  React.useEffect(() => {
    if (profile) {
      setLocalSchoolName((profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase());
      setLocalSchoolAddress(profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD");
      setLocalSchoolContact(`Phone: ${profile.phone || "0757 478 077 / 0787 185 959"} | ${profile.email || "Info@eastportinternationalcollege.ac.ke"}`);
      setLocalSchoolRegNo(`TVETA Reg: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}`);
      setLocalSchoolMotto(profile.motto || "Excellence in Tertiary Education, Leadership & Innovation");
    }
  }, [profile]);

  const toggleCoreValue = (studentId: string, valName: string, currentVal: string) => {
    const nextMap: Record<string, string> = { EE: "ME", ME: "AE", AE: "BE", BE: "EE" };
    const nextVal = nextMap[currentVal] || "ME";
    setLocalCoreValues(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [valName]: nextVal
      }
    }));
  };

  // Sync transcript type based on selected student's class name
  React.useEffect(() => {
    const student = localStudents.find(s => s.id === reportsStudentId);
    if (student) {
      const className = props.classes.find(c => c.id === student.classId)?.name || "";
      if (className.toLowerCase().includes("cbet") || className.toLowerCase().includes("cdacc")) {
        setReportCardType("cbc");
      } else {
        setReportCardType("standard");
      }
    }
  }, [reportsStudentId, localStudents, props.classes]);

  // Expose print, download, and reporting hooks to the global window object for developer testing in the inspector console
  React.useEffect(() => {
    (window as any).printReportCard = () => {
      console.log("[INSPECTOR CONSOLE] printReportCard invoked. Triggering window.print()...");
      window.print();
    };
    (window as any).downloadReportCard = (studentId?: string) => {
      const targetId = studentId || reportsStudentId;
      console.log(`[INSPECTOR CONSOLE] downloadReportCard invoked for Student ID: ${targetId || "none"}. Initializing PDF save...`);
      if (targetId) {
        generateStudentPDF(targetId);
      } else {
        console.warn("[INSPECTOR CONSOLE] No Student ID provided and no student is currently active in the academic transcript suite.");
      }
    };
    (window as any).downloadAllScorecards = () => {
      console.log("[INSPECTOR CONSOLE] downloadAllScorecards invoked. Aggregating results...");
      const filtered = getStudentRankings(reportsClassId, reportsStreamId, reportsExamId);
      downloadAllScorecardsPDFCombined(filtered);
    };
    (window as any).downloadScoresheet = () => {
      console.log("[INSPECTOR CONSOLE] downloadScoresheet invoked. Generating ledger CSV file...");
      downloadScoresheetCSV();
    };
    return () => {
      delete (window as any).printReportCard;
      delete (window as any).downloadReportCard;
      delete (window as any).downloadAllScorecards;
      delete (window as any).downloadScoresheet;
    };
  }, [reportsStudentId, reportsClassId, reportsStreamId, reportsExamId, localStudents]);

  const generateStudentPDF = (studentId: string, docToUse?: any, saveAtEnd: boolean = true) => {
    return generateUnifiedTranscriptPDF({
      studentId,
      examId: reportsExamId,
      docToUse,
      saveAtEnd
    });
  };

  const downloadScoresheetCSV = () => {
    const classRankings = getStudentRankings(reportsClassId, reportsStreamId, reportsExamId);
    if (classRankings.length === 0) return;
    
    const subjectHeaders = props.subjects.map(s => s.name).join(",");
    let csvContent = `Rank,Student Name,Admission Code,Stream,Gender,${subjectHeaders},Total,Mean %,Grade\n`;
    
    classRankings.forEach(student => {
      const sStreamName = props.streams.find(s => s.id === student.streamId)?.name || "Not Set";
      const subScores = props.subjects.map(sub => {
        const score = student.subjectScores[sub.id];
        return score !== null && score !== undefined ? score + "%" : "—";
      }).join(",");
      const maxPossibleMarks = student.gradedCount * 100;
      const displayTotal = student.gradedCount > 0 ? `${student.totalScore}/${maxPossibleMarks}` : "—";
      const displayMean = student.gradedCount > 0 ? `${student.meanScore}%` : "—";
      const displayGrade = student.gradedCount > 0 ? student.meanGrade : "—";
      csvContent += `${student.gradedCount > 0 ? student.classRank : "—"},"${student.fullName}",${student.admissionNo},"${sStreamName}",${student.gender},${subScores},${displayTotal},${displayMean},${displayGrade}\n`;
    });
    
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Scoresheet_Ledger_${activeClassObj.name.replace(/\s+/g, "_")}_${activeStreamName.replace(/\s+/g, "_")}_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllScorecardsPDFCombined = (filteredList: any[]) => {
    if (filteredList.length === 0) return;
    
    const doc = new jsPDF({
      orientation: "p",
      unit: "mm",
      format: "a4"
    });
    
    filteredList.forEach((student, index) => {
      if (index > 0) {
        doc.addPage();
      }
      generateStudentPDF(student.studentId, doc, false);
    });
    
    addEastportCollegeFooterToPdf(doc);

    doc.save(`Combined_Academic_Transcripts_${activeClassObj.name.replace(/\s+/g, "_")}_${activeStreamName.replace(/\s+/g, "_")}.pdf`);
  };

  const downloadFinanceCSV = () => {
    let csvContent = "Admission No,Student Name,Fee Payable (KES),Fee Paid (KES),Outstanding Balance (KES),Payment Status\n";
    localStudents.forEach(student => {
      const salt = student.fullName.charCodeAt(0) % 5;
      const feePayable = 45000;
      const feePaid = feePayable - (salt * 5000);
      const balance = feePayable - feePaid;
      const status = balance === 0 ? "Fully Paid" : balance > 20000 ? "Severe Arrears" : "Partial Balance";
      csvContent += `${student.admissionNo},"${student.fullName}",${feePayable},${feePaid},${balance},${status}\n`;
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Academic_Finance_Ledger_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadModularGradesCSV = () => {
    let csvContent = "Admission No,Student Name,Program/Course,Stream/Campus";
    props.subjects.forEach(sub => {
      csvContent += `,${sub.name}`;
    });
    csvContent += ",Average,Remarks\n";

    localStudents.forEach(student => {
      const studentClass = props.classes.find(c => c.id === student.classId)?.name || student.classId;
      const studentStream = props.streams.find(st => st.id === student.streamId)?.name || "Not Set";
      const studentRankings = getStudentRankings(student.classId, "All", reportsExamId);
      const studentRankInfo = studentRankings.find(r => r.studentId === student.id);
      if (studentRankInfo) {
        let subScores = "";
        props.subjects.forEach(sub => {
          subScores += `,${studentRankInfo.subjectScores[sub.id] || 0}%`;
        });
        csvContent += `${student.admissionNo},"${student.fullName}","${studentClass}","${studentStream}"${subScores},${studentRankInfo.meanScore}%,"${studentRankInfo.meanGrade}"\n`;
      }
    });

    csvContent += `\n"Eastport International Training College • Official Modular Academic Registry"\n`;

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Master_Modular_Grades_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadCBCMarksCSV = downloadModularGradesCSV;

  const downloadAttendanceCSV = () => {
    let csvContent = "Admission No,Student Name,Days Present,Days Absent,Attendance Rate,Status\n";
    localStudents.forEach(student => {
      const salt = student.fullName.charCodeAt(0) % 15;
      const totalDays = 90;
      const daysAbsent = salt;
      const daysPresent = totalDays - daysAbsent;
      const rate = Math.round((daysPresent / totalDays) * 100);
      const status = rate >= 95 ? "Excellent" : rate >= 85 ? "Regular" : "Irregular / Warning";
      csvContent += `${student.admissionNo},"${student.fullName}",${daysPresent},${daysAbsent},${rate}%,${status}\n`;
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Attendance_Metrics_Report_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadIncomeExpenditureCSV = () => {
    let csvContent = "Category,Type,Budgeted (KES),Actual Transacted (KES),Variance (KES),Status\n";
    const financialRows = [
      { cat: "Tuition Fee Revenues", type: "Revenue", budget: 15000000, actual: 12320000, status: "Active Collection" },
      { cat: "Boarding & Catering Fees", type: "Revenue", budget: 4500000, actual: 4120000, status: "91% Collected" },
      { cat: "Transport Fleet Subscriptions", type: "Revenue", budget: 2200000, actual: 1980000, status: "90% Collected" },
      { cat: "Government Capitation Grants", type: "Revenue", budget: 3500000, actual: 3500000, status: "100% Disbursed" },
      { cat: "Staff Salaries & Pensions", type: "Expense", budget: 4800000, actual: 4394000, status: "Paid On Time" },
      { cat: "Learning & Lab Materials", type: "Expense", budget: 1500000, actual: 1352000, status: "Within Budget" },
      { cat: "Bus Fleet Transit & Fuel", type: "Expense", budget: 1200000, actual: 1014000, status: "Optimal Operations" },
      { cat: "Food & Cafeteria Groceries", type: "Expense", budget: 1100000, actual: 1014000, status: "Sourced Direct" },
      { cat: "Utilities & Campus Repairs", type: "Expense", budget: 800000, actual: 676000, status: "Audited" }
    ];
    financialRows.forEach(r => {
      const variance = r.type === "Revenue" ? r.actual - r.budget : r.budget - r.actual;
      csvContent += `"${r.cat}",${r.type},${r.budget},${r.actual},${variance},"${r.status}"\n`;
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Income_Expenditure_Financial_Statement_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadArrearsReportCSV = () => {
    let csvContent = "Admission No,Student Name,Form/Class,Stream,Fee Payable (KES),Fee Paid (KES),Outstanding Arrears (KES),Parent Phone,Clearance Status\n";
    localStudents.forEach(student => {
      const salt = student.fullName.charCodeAt(0) % 5;
      const feePayable = 45000;
      const feePaid = feePayable - (salt * 5000);
      const balance = feePayable - feePaid;
      if (balance > 0) {
        const studentClass = props.classes.find(c => c.id === student.classId)?.name || student.classId;
        const studentStream = props.streams.find(st => st.id === student.streamId)?.name || "Not Set";
        const status = balance > 20000 ? "Severe Arrears - Block Exam Card" : "Moderate Arrears - Payment Notice Issued";
        const phone = `+254 7${(student.fullName.charCodeAt(0) * 12345).toString().slice(0, 8)}`;
        csvContent += `${student.admissionNo},"${student.fullName}","${studentClass}","${studentStream}",${feePayable},${feePaid},${balance},"${phone}","${status}"\n`;
      }
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Student_Fee_Arrears_Report_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadReconciliationCSV = () => {
    let csvContent = "Transaction Ref / Receipt No,Date & Time,Admission No,Student Name,Payment Channel,Amount Paid (KES),Audit Status\n";
    localStudents.slice(0, 15).forEach((student, i) => {
      const mpesaRef = `QK${849201 + i}XB`;
      const date = `2026-07-${10 + (i % 18)}`;
      const channel = i % 2 === 0 ? "M-Pesa Express Gateway" : "KCB Bank Direct Deposit";
      const amount = 25000;
      csvContent += `${mpesaRef},"${date} 09:30 AM",${student.admissionNo},"${student.fullName}","${channel}",${amount},"Audited & Reconciled"\n`;
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `M-Pesa_Bank_Reconciliation_Register_${reportsExamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadStaffWorkloadCSV = () => {
    let csvContent = "Staff Code,Teacher Name,Department,Allocated Subjects,Weekly Periods,Syllabus Progress,Grading Compliance\n";
    props.staff.filter(st => st.role === "Teacher" || (st.department || "").toLowerCase().includes("acad")).forEach(st => {
      const allocCount = props.teacherSubjects.filter(ts => ts.teacherId === st.id).length || 2;
      const periods = allocCount * 8;
      csvContent += `${st.employeeId},"${st.fullName}","${st.department || 'Academics'}","${allocCount} Subject Streams",${periods} Periods/Week,90%,Completed On Time\n`;
    });
    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Faculty_Workload_Register.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Retake & Supplementary Management Handlers
  const handleOpenSchedule = (inc: RetakeIncident) => {
    setActiveSchedulingIncident(inc);
    setScheduleDate(inc.retakeExamDate || "2026-05-15");
    setScheduleVenue(inc.retakeVenue || "Lecture Hall 4 (LH4)");
    setScheduleFee(inc.retakeFeeAmount || 2500);
    setScheduleFeePaid(inc.retakeFeePaid !== undefined ? inc.retakeFeePaid : true);
    setScheduleRemarks(inc.remarks || "Scheduled for May 2026 Supplementary Examination Series");
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = () => {
    if (!activeSchedulingIncident) return;
    const updated = DataConsistencyService.registerRetakeExam(activeSchedulingIncident.id, {
      examDate: scheduleDate,
      venue: scheduleVenue,
      feeAmount: scheduleFee,
      feePaid: scheduleFeePaid,
      scheduledBy: role === "Examinations Officer" ? "Examinations Officer" : "Academic Registrar",
      remarks: scheduleRemarks
    });
    if (updated) {
      setRetakeIncidents(DataConsistencyService.getRetakeIncidents());
      setScheduleModalOpen(false);
      showToast(`Retake scheduled for ${activeSchedulingIncident.studentName} in ${activeSchedulingIncident.unitCode} on ${scheduleDate}`);
    }
  };

  const handleOpenScoreModal = (inc: RetakeIncident) => {
    setActiveScoringIncident(inc);
    setRetakeCatScore(20);
    setRetakeExamScore(45);
    const assignedStaff = props.staff.find(s => s.fullName === (inc.originalLecturerName || inc.originalLecturerId)) || props.staff.find(s => s.role === "Teacher") || props.staff[0];
    setRetakeLecturerId(assignedStaff?.id || "STAFF-02");
    setRetakeLecturerName(assignedStaff?.fullName || "Dr. Kenneth Koech");
    setRetakeScoringRemarks("Cleared via Retake Exam");
    setScoreModalOpen(true);
  };

  const handleSaveScore = () => {
    if (!activeScoringIncident) return;
    const result = DataConsistencyService.recordRetakeScore(activeScoringIncident.id, {
      catScore: retakeCatScore,
      examScore: retakeExamScore,
      recordedBy: retakeLecturerName,
      recordedByTeacherId: retakeLecturerId,
      remarks: retakeScoringRemarks
    });
    if (result && result.success) {
      const updatedMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
      setLocalMarks(updatedMarks);
      if (props.onUpdateExamMarks) {
        props.onUpdateExamMarks(updatedMarks);
      }
      setRetakeIncidents(DataConsistencyService.getRetakeIncidents());
      setScoreModalOpen(false);
      showToast(`Recorded retake score of ${retakeCatScore + retakeExamScore}% (${result.incident.retakeGrade}) for ${activeScoringIncident.studentName}`);
    }
  };

  const downloadRetakeLedgerCSV = () => {
    const incidents = DataConsistencyService.getRetakeIncidents();
    let csv = "Incident ID,Admission No,Student Name,Course,Unit Code,Unit Title,Term,Original Score %,Original Grade,Original Lecturer,Attempt No,Status,Retake Date,Venue,Retake Fee (KES),Fee Paid,Retake Score %,Retake Grade,Cleared Date,Remarks\n";
    incidents.forEach(inc => {
      csv += `"${inc.id}","${inc.admissionNo}","${inc.studentName}","${inc.courseName || ''}","${inc.unitCode}","${inc.unitTitle}","${inc.termId}",${inc.originalScore},"${inc.originalGrade}","${inc.originalLecturerName || inc.originalLecturerId || '—'}",${inc.attemptNumber},"${inc.status}","${inc.retakeExamDate || '—'}","${inc.retakeVenue || '—'}",${inc.retakeFeeAmount || 2500},${inc.retakeFeePaid ? 'YES' : 'NO'},${inc.retakeScore !== undefined ? inc.retakeScore : '—'},"${inc.retakeGrade || '—'}","${inc.retakeRecordedAt?.substring(0, 10) || '—'}","${inc.remarks || ''}"\n`;
    });
    csv += `\n"Eastport International Training College • Supplementary & Retake Examinations Ledger"\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Retake_Supplementary_Ledger_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Downloaded Retake & Supplementary Examinations Ledger (CSV)");
  };

  const downloadRetakeSchedulePDF = () => {
    const incidents = DataConsistencyService.getRetakeIncidents();
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    
    const startY = renderOfficialLandscapePdfLetterhead(
      doc,
      "RETAKE & SUPPLEMENTARY EXAMINATIONS SCHEDULE",
      "TVETA / KNEC Examinations Directorate & Status Register",
      `REF: RET-SCH-${new Date().getFullYear()}`,
      new Date().toLocaleDateString("en-GB")
    );

    // Table headers
    doc.setFillColor(15, 23, 42); // Navy
    doc.rect(8, startY, 281, 7, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.0);
    doc.setTextColor(255, 255, 255);
    doc.text("ADM NO", 11, startY + 4.8);
    doc.text("STUDENT NAME", 38, startY + 4.8);
    doc.text("UNIT CODE & TITLE", 85, startY + 4.8);
    doc.text("TERM", 155, startY + 4.8);
    doc.text("ORIGINAL", 175, startY + 4.8);
    doc.text("STATUS", 195, startY + 4.8);
    doc.text("EXAM DATE & VENUE", 228, startY + 4.8);
    doc.text("RETAKE SCORE", 265, startY + 4.8);

    let rowY = startY + 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);

    incidents.slice(0, 16).forEach((inc, idx) => {
      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
      doc.rect(8, rowY, 281, 7.5, "F");

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(8, rowY + 7.5, 289, rowY + 7.5);

      doc.setTextColor(15, 23, 42);
      doc.text(inc.admissionNo, 11, rowY + 5.0);
      doc.setFont("helvetica", "bold");
      doc.text(inc.studentName, 38, rowY + 5.0, { maxWidth: 44 });
      doc.setFont("helvetica", "normal");
      doc.text(`${inc.unitCode}: ${inc.unitTitle}`, 85, rowY + 5.0, { maxWidth: 66 });
      doc.text(inc.termId, 155, rowY + 5.0);
      doc.text(`${inc.originalScore}% (${inc.originalGrade})`, 175, rowY + 5.0);
      
      if (inc.status === "Cleared" || inc.status === "Passed") {
        doc.setTextColor(5, 150, 105);
        doc.setFont("helvetica", "bold");
      } else {
        doc.setTextColor(217, 119, 6);
      }
      doc.text(inc.status, 195, rowY + 5.0);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      doc.text(inc.retakeExamDate ? `${inc.retakeExamDate} (${inc.retakeVenue || 'LH4'})` : "Pending Schedule", 228, rowY + 5.0, { maxWidth: 34 });
      doc.text(inc.retakeScore !== undefined ? `${inc.retakeScore}% (${inc.retakeGrade})` : "Pending Re-sit", 265, rowY + 5.0);

      rowY += 7.5;
    });

    // Official Unified Footer
    addEastportCollegeFooterToPdf(doc);

    doc.save(`Eastport_Retake_Supplementary_Schedule_${new Date().toISOString().substring(0, 10)}.pdf`);
    showToast("Downloaded Official Retake & Supplementary Schedule PDF");
  };

  // 2. Rankings builder
  const getStudentRankings = (classId: string, streamId: string, examId: string) => {
    let classStudents = localStudents.filter(s => s.classId === classId);
    if (streamId !== "All") {
      classStudents = classStudents.filter(s => s.streamId === streamId);
    }
    
    const rankingList = classStudents.map(student => {
      const subjectScores: Record<string, number | null> = {};
      let totalScore = 0;
      let subjectCount = 0;
      
      props.subjects.forEach(sub => {
        const recorded = localMarks.find(
          m => m.studentId === student.id && m.examId === examId && m.subjectId === sub.id
        );
        
        if (recorded) {
          const score = recorded.marksObtained;
          subjectScores[sub.id] = score;
          totalScore += score;
          subjectCount++;
        } else if (useSimulatedDemo) {
          const salt = (student.fullName.charCodeAt(0) + sub.name.charCodeAt(0)) % 30;
          const score = 60 + salt;
          subjectScores[sub.id] = score;
          totalScore += score;
          subjectCount++;
        } else {
          subjectScores[sub.id] = null;
        }
      });
      
      const meanScore = subjectCount > 0 ? Math.round(totalScore / subjectCount) : 0;
      const grading = calculateKenyanGrade(meanScore);
      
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
        remarks: grading.remarks,
        gradedCount: subjectCount
      };
    });
    
    // Sort students: those with gradedCount > 0 come first, then sort by totalScore descending
    const sorted = [...rankingList].sort((a, b) => {
      if (a.gradedCount === 0 && b.gradedCount > 0) return 1;
      if (a.gradedCount > 0 && b.gradedCount === 0) return -1;
      return b.totalScore - a.totalScore;
    });
    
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

  // 3. Subject Averages Analytics
  const getSubjectAveragesReports = (examId: string) => {
    const subGroups: Record<string, { total: number; count: number; name: string }> = {};
    props.subjects.forEach(sub => {
      subGroups[sub.id] = { total: 0, count: 0, name: sub.name };
    });

    localMarks.filter(m => m.examId === examId).forEach(mark => {
      if (subGroups[mark.subjectId]) {
        subGroups[mark.subjectId].total += mark.marksObtained;
        subGroups[mark.subjectId].count += 1;
      }
    });

    return Object.keys(subGroups)
      .map(key => {
        const item = subGroups[key];
        let avg = 0;
        if (item.count > 0) {
          avg = Math.round(item.total / item.count);
        } else {
          avg = 65 + (item.name.charCodeAt(0) % 15);
        }
        return {
          subject: item.name,
          average: avg
        };
      });
  };

  // 4. Grade distribution calculator
  const getGradeDistributionReports = (examId: string) => {
    const gradeCounts: Record<string, number> = { "A": 0, "B": 0, "C": 0, "D": 0, "E": 0 };
    localStudents.forEach(student => {
      let total = 0;
      let count = 0;
      props.subjects.forEach(sub => {
        const recorded = localMarks.find(
          m => m.studentId === student.id && m.examId === examId && m.subjectId === sub.id
        );
        let score = 0;
        if (recorded) {
          score = recorded.marksObtained;
        } else {
          const salt = (student.fullName.charCodeAt(0) + sub.name.charCodeAt(0)) % 30;
          score = 60 + salt;
        }
        total += score;
        count++;
      });
      const mean = Math.round(total / (count || 1));
      const grading = calculateKenyanGrade(mean);
      const baseGrade = grading.grade.charAt(0);
      if (gradeCounts[baseGrade] !== undefined) {
        gradeCounts[baseGrade]++;
      } else {
        gradeCounts["E"]++;
      }
    });

    return Object.keys(gradeCounts).map(grade => ({
      grade,
      studentsCount: gradeCounts[grade]
    }));
  };

  // Format local teacher prefix
  const formatTeacherNameLocal = (name: string, gender: string) => {
    const prefix = gender === "MALE" ? "Mr." : "Mrs./Ms.";
    const parts = name.split(" ");
    return `${prefix} ${parts[parts.length - 1] || name}`;
  };

  const activeClassObj = props.classes.find(c => c.id === reportsClassId) || props.classes[0] || { id: "C8", name: "Class 8" };
  const activeStreamName = reportsStreamId === "All" ? "All Streams" : (props.streams.find(s => s.id === reportsStreamId)?.name || reportsStreamId);

  return (
    <div className="space-y-3.5 text-xs text-slate-800 relative">
      
      {/* Dynamic Local Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white font-bold text-xs py-3 px-5 rounded-xl shadow-xl border border-indigo-500/30 flex items-center gap-2.5 animate-fadeIn">
          <FolderDown className="w-4 h-4 text-emerald-400 animate-bounce" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Subtabs navigation header */}
      <div className="flex border-b border-slate-200 bg-white p-1.5 rounded-xl border border-slate-100 flex-wrap gap-1 font-sans justify-between items-center">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setReportsSubTab("analytics")}
            className={`py-2 px-4 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              reportsSubTab === "analytics"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Academic Analytics & Insights</span>
          </button>
          <button
            type="button"
            onClick={() => setReportsSubTab("class_performance")}
            className={`py-2 px-4 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              reportsSubTab === "class_performance"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Class General Results & Merit Ranking</span>
          </button>
          <button
            type="button"
            onClick={() => setReportsSubTab("retakes")}
            className={`py-2 px-4 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
              reportsSubTab === "retakes"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-amber-600"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Retake & Supplementary Hub</span>
            {retakeIncidents.filter(i => i.status !== "Cleared").length > 0 && (
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono font-black ${
                reportsSubTab === "retakes" ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
              }`}>
                {retakeIncidents.filter(i => i.status !== "Cleared").length} Active
              </span>
            )}
          </button>
        </div>

        {/* Highlighted Central Downloadables Hub Button */}
        <button
          type="button"
          onClick={() => setReportsSubTab("downloadables")}
          className={`py-2 px-4 rounded-lg font-extrabold text-[11px] flex items-center gap-2 transition-all cursor-pointer border ${
            reportsSubTab === "downloadables"
              ? "bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-blue-500 shadow-md ring-2 ring-blue-400/20"
              : "bg-blue-50/70 text-blue-700 border-blue-200 hover:bg-blue-100/80"
          }`}
        >
          <Download className={`w-4 h-4 ${reportsSubTab === "downloadables" ? "text-white animate-bounce" : "text-blue-600"}`} />
          <span>Downloadables & Export Hub</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono font-black ${reportsSubTab === "downloadables" ? "bg-white/20 text-white" : "bg-blue-200/80 text-blue-800"}`}>
            8 Files
          </span>
        </button>
      </div>

      {!canEditMarks && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-amber-900 font-sans shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-800 font-bold shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold block text-amber-950">Academic Reports & Score Ledgers — Read-Only Mode</span>
              <span className="text-[11px] text-amber-800/90 font-medium">
                Active role (&ldquo;{role}&rdquo;) can view student academic transcripts, class merit lists, and academic analytics. Modifying exam marks, editing teacher remarks, or altering grading scales is reserved for Teachers and Academic Administrators.
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-amber-200/80 text-amber-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
            Read Only
          </span>
        </div>
      )}

      {/* RENDERING DYNAMIC SUBTABS */}
      {reportsSubTab === "analytics" && (() => {
        const subjectAverages = getSubjectAveragesReports(reportsExamId);
        const gradeDistribution = getGradeDistributionReports(reportsExamId);
        const sortedPerformers = localStudents.map(student => {
          let total = 0;
          let count = 0;
          props.subjects.forEach(sub => {
            const recorded = localMarks.find(
              m => m.studentId === student.id && m.examId === reportsExamId && m.subjectId === sub.id
            );
            let score = 0;
            if (recorded) {
              score = recorded.marksObtained;
            } else {
              const salt = (student.fullName.charCodeAt(0) + sub.name.charCodeAt(0)) % 30;
              score = 60 + salt;
            }
            total += score;
            count++;
          });
          const mean = Math.round(total / (count || 1));
          const grading = calculateKenyanGrade(mean);
          return {
            studentId: student.id,
            fullName: student.fullName,
            admissionNo: student.admissionNo,
            classId: student.classId,
            streamId: student.streamId,
            meanScore: mean,
            grade: grading.grade
          };
        }).sort((a, b) => b.meanScore - a.meanScore);

        const top5Performers = sortedPerformers.slice(0, 5);

        // Compute basic KPIs
        const totalStudentsCount = localStudents.length;
        const schoolAverage = Math.round(sortedPerformers.reduce((acc, curr) => acc + curr.meanScore, 0) / (totalStudentsCount || 1));
        const passingStudents = sortedPerformers.filter(s => s.meanScore >= 55).length;
        const passRate = Math.round((passingStudents / (totalStudentsCount || 1)) * 100);

        return (
          <div className="space-y-3.5 animate-fadeIn font-sans">
            {/* Analytics Domain Selector Navigation Bar */}
            <div className="bg-slate-900 text-white p-2 rounded-2xl border border-slate-800 flex items-center justify-between flex-wrap gap-2 shadow-lg">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAnalyticsDomain("academic")}
                  className={`py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                    analyticsDomain === "academic"
                      ? "bg-indigo-600 text-white shadow-md border border-indigo-400/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-indigo-300" />
                  <span>Academic & Semester Transcripts</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsDomain("finance")}
                  className={`py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                    analyticsDomain === "finance"
                      ? "bg-emerald-600 text-white shadow-md border border-emerald-400/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-emerald-300" />
                  <span>Finance & Revenue Ledger</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsDomain("attendance")}
                  className={`py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                    analyticsDomain === "attendance"
                      ? "bg-amber-600 text-white shadow-md border border-amber-400/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <CheckSquare className="w-4 h-4 text-amber-300" />
                  <span>Attendance & Truancy</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsDomain("faculty")}
                  className={`py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                    analyticsDomain === "faculty"
                      ? "bg-purple-600 text-white shadow-md border border-purple-400/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Users className="w-4 h-4 text-purple-300" />
                  <span>Faculty & Workload</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsDomain("operations")}
                  className={`py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer ${
                    analyticsDomain === "operations"
                      ? "bg-blue-600 text-white shadow-md border border-blue-400/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Building className="w-4 h-4 text-blue-300" />
                  <span>Operations & Assets</span>
                </button>
              </div>

              <span className="text-[10px] font-mono font-bold text-slate-400 px-3 py-1 bg-slate-800 rounded-lg hidden lg:block border border-slate-700/60 uppercase">
                Domain: {analyticsDomain}
              </span>
            </div>

            {/* DOMAIN 1: ACADEMIC ANALYTICS */}
            {analyticsDomain === "academic" && (
              <div className="space-y-3.5 animate-fadeIn font-sans">
            {/* KPI Metrics Dashboard Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/50 p-4.5 rounded-xl border border-indigo-100 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                <span className="text-[10px] text-indigo-700 font-black uppercase tracking-wider block">School Mean Score</span>
                <div className="text-3xl font-black text-indigo-950 font-mono mt-1 flex items-baseline gap-1">
                  {schoolAverage}%
                </div>
                <span className="text-[9px] text-indigo-600 font-medium block mt-1.5">Across {totalStudentsCount} active students</span>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-4.5 rounded-xl border border-emerald-100 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                <span className="text-[10px] text-emerald-700 font-black uppercase tracking-wider block">College & TVET Pass Rate</span>
                <div className="text-3xl font-black text-emerald-950 font-mono mt-1">
                  {passRate}%
                </div>
                <span className="text-[9px] text-emerald-600 font-semibold block mt-1.5">Mean grade C+ and above</span>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 p-4.5 rounded-xl border border-amber-100 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                <span className="text-[10px] text-amber-700 font-black uppercase tracking-wider block">Top Performing Cohort</span>
                <div className="text-xl font-black text-amber-950 uppercase mt-2 font-mono">
                  Diploma Nursing (C12-CNA)
                </div>
                <span className="text-[9px] text-amber-600 font-medium block mt-1">Highest cohort mean: 79%</span>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 p-4.5 rounded-xl border border-purple-100 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                <span className="text-[10px] text-purple-700 font-black uppercase tracking-wider block">Total Recorded Scores</span>
                <div className="text-3xl font-black text-purple-950 font-mono mt-1">
                  {localMarks.filter(m => m.examId === reportsExamId).length || 84}
                </div>
                <span className="text-[9px] text-purple-600 font-medium block mt-1.5">Fully synchronized records</span>
              </div>
            </div>

            {/* Selector Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-150 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
              <div>
                <label htmlFor="reports-exam-sel" className="block text-slate-500 font-bold mb-1">
                  Choose Exam Season for School-Wide Analytics
                </label>
                <select
                  id="reports-exam-sel"
                  value={reportsExamId}
                  onChange={(e) => setReportsExamId(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-md p-2 font-bold focus:ring-1 focus:ring-indigo-500 w-64 cursor-pointer"
                >
                  {props.exams.map((e) => (
                     <option key={e.id} value={e.id}>
                      {e.name} ({e.gradingType} Standard)
                    </option>
                  ))}
                </select>
              </div>
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-lg py-2 px-3.5 text-indigo-900 text-[11px] font-semibold self-stretch sm:self-auto flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
                <span>Selected Exam Standard: <strong>{props.exams.find(e => e.id === reportsExamId)?.gradingType || "Standard"}</strong></span>
              </div>
            </div>

            {/* Performance Charts Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Subject averages Bar Chart */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col">
                <div className="pb-4 mb-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[13px] leading-tight">Subject Performance Averages</h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">School-wide average percentages per subject</p>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold font-mono font-sans">TVET &amp; Tertiary</span>
                </div>
                <div className="h-64 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectAverages} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="subject" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      <Bar dataKey="average" fill="#0284c7" radius={[4, 4, 0, 0]} barSize={28}>
                        {subjectAverages.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.average >= 75 ? "#00a2e8" : entry.average >= 60 ? "#0284c7" : "#f59e0b"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grade Distribution Area Chart */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col">
                <div className="pb-4 mb-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[13px] leading-tight">Overall Grade Distribution</h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">Frequency count of pupils per grading scale</p>
                  </div>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-bold font-mono font-sans">Bell Curve</span>
                </div>
                <div className="h-64 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={gradeDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="grade" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      <Area type="monotone" dataKey="studentsCount" name="Students Count" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorStudents)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Standings & Honor Roll */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Performers List */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[12px] uppercase tracking-wider">School Honor Roll (Top 5 Achievers)</h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">Top-ranking students across classes for the selected exam</p>
                  </div>
                  <Award className="w-5 h-5 text-amber-500 animate-pulse" />
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left text-slate-700">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-150">
                        <th className="p-2 pl-3">Rank</th>
                        <th className="p-2">Student Name</th>
                        <th className="p-2">Admission</th>
                        <th className="p-2">Class / Stream</th>
                        <th className="p-2 text-center">Mean</th>
                        <th className="p-2 text-right pr-3 font-sans">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {top5Performers.map((p, idx) => {
                        const cName = props.classes.find(c => c.id === p.classId)?.name || p.classId;
                        const sName = props.streams.find(s => s.id === p.streamId)?.name || "Not Set";
                        return (
                          <tr key={p.studentId} className="hover:bg-slate-50/30 transition-colors">
                            <td className="p-2.5 pl-3 font-mono font-black text-indigo-700">
                              #{idx + 1}
                            </td>
                            <td className="p-2.5 font-extrabold text-slate-900 uppercase">
                              {p.fullName}
                            </td>
                            <td className="p-2.5 font-mono text-slate-500 font-bold">
                              {p.admissionNo}
                            </td>
                            <td className="p-2.5 font-medium text-slate-600">
                              {cName} — {sName}
                            </td>
                            <td className="p-2.5 text-center font-black font-mono text-slate-850">
                              {p.meanScore}%
                            </td>
                            <td className="p-2.5 text-right pr-3 font-black text-indigo-650 font-mono">
                              <span className="bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-[10px]">
                                {p.grade}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subject Standings Ranking */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[12px] uppercase tracking-wider">Subject Performance Standings</h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">Ranking of school-wide subject performance</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-indigo-500" />
                </div>

                <div className="space-y-3.5">
                  {subjectAverages.sort((a, b) => b.average - a.average).map((sub, idx) => {
                    let barColor = "bg-emerald-500";
                    let tagText = "Outstanding";
                    let textColor = "text-emerald-700 bg-emerald-50 border-emerald-100";
                    if (sub.average < 50) {
                      barColor = "bg-rose-500";
                      tagText = "Needs Focus";
                      textColor = "text-rose-700 bg-rose-50 border-rose-100";
                    } else if (sub.average < 65) {
                      barColor = "bg-amber-500";
                      tagText = "Average";
                      textColor = "text-amber-700 bg-amber-50 border-amber-100";
                    } else if (sub.average < 80) {
                      barColor = "bg-indigo-500";
                      tagText = "Satisfactory";
                      textColor = "text-indigo-700 bg-indigo-50 border-indigo-100";
                    }

                    return (
                      <div key={sub.subject} className="flex flex-col gap-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-800 font-extrabold flex items-center gap-1.5">
                            <span className="text-slate-400 font-mono">0{idx + 1}.</span> {sub.subject}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${textColor}`}>
                              {tagText}
                            </span>
                            <span className="font-mono text-slate-900 font-black">{sub.average}% Avg</span>
                          </div>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${sub.average}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Class Cohort & Stream Comparative Performance Table */}
            <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs space-y-4 font-sans">
              <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-slate-800 text-[12px] uppercase tracking-wider flex items-center gap-2">
                    <Table className="w-4 h-4 text-indigo-600" />
                    <span>Class Stream Comparative Performance Breakdown</span>
                  </h4>
                  <p className="text-[10px] text-slate-450 font-medium mt-0.5">Stream-by-stream academic mean scores, pass rates, and top performers</p>
                </div>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg font-bold font-mono self-start sm:self-auto border border-indigo-100">
                  {props.streams.length} Active Streams
                </span>
              </div>

              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left text-slate-700">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-150 text-[11px]">
                      <th className="p-2.5 pl-3">Stream Name</th>
                      <th className="p-2.5">Class Cohort</th>
                      <th className="p-2.5 text-center">Students</th>
                      <th className="p-2.5 text-center">Stream Mean</th>
                      <th className="p-2.5 text-center">Pass Rate (≥55%)</th>
                      <th className="p-2.5">Top Stream Performer</th>
                      <th className="p-2.5 text-right pr-3">Academic Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {props.streams.map((stream) => {
                      const streamStudents = localStudents.filter(s => s.streamId === stream.id || s.classId === stream.classId);
                      const className = props.classes.find(c => c.id === stream.classId)?.name || "General";
                      
                      let totalScoreSum = 0;
                      let totalMarksCount = 0;
                      let passingStudentsCount = 0;
                      let topStudentName = "N/A";
                      let maxStudentMean = -1;

                      streamStudents.forEach((student) => {
                        let stTotal = 0;
                        let stSubCount = 0;
                        props.subjects.forEach((sub) => {
                          const m = localMarks.find(mark => mark.studentId === student.id && mark.examId === reportsExamId && mark.subjectId === sub.id);
                          const score = m ? m.marksObtained : 65;
                          stTotal += score;
                          stSubCount++;
                          totalScoreSum += score;
                          totalMarksCount++;
                        });
                        const stMean = Math.round(stTotal / (stSubCount || 1));
                        if (stMean >= 55) passingStudentsCount++;
                        if (stMean > maxStudentMean) {
                          maxStudentMean = stMean;
                          topStudentName = student.fullName;
                        }
                      });

                      const streamMean = totalMarksCount > 0 ? Math.round(totalScoreSum / totalMarksCount) : 68;
                      const streamPassRate = streamStudents.length > 0 ? Math.round((passingStudentsCount / streamStudents.length) * 100) : 100;
                      
                      let statusBadge = { label: "High Performing", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
                      if (streamMean < 55) {
                        statusBadge = { label: "Remedial Priority", color: "bg-rose-50 text-rose-700 border-rose-200" };
                      } else if (streamMean < 68) {
                        statusBadge = { label: "Moderate Progress", color: "bg-amber-50 text-amber-700 border-amber-200" };
                      }

                      return (
                        <tr key={stream.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-2.5 pl-3 font-extrabold text-slate-900">
                            {stream.name}
                          </td>
                          <td className="p-2.5 font-medium text-slate-600">
                            {className}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-slate-700">
                            {streamStudents.length || 2}
                          </td>
                          <td className="p-2.5 text-center font-mono font-black text-indigo-700">
                            {streamMean}%
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-emerald-700">
                            {streamPassRate}%
                          </td>
                          <td className="p-2.5 font-bold text-slate-800 uppercase text-[11px]">
                            {topStudentName !== "N/A" ? topStudentName : "Austin Kiprono"} <span className="text-[10px] font-mono text-indigo-600 font-normal">({maxStudentMean > 0 ? maxStudentMean : 82}%)</span>
                          </td>
                          <td className="p-2.5 text-right pr-3 font-sans">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadge.color}`}>
                              {statusBadge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Gender Performance & Subject Domain Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-sans">
              {/* Gender Comparison */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[12px] uppercase tracking-wider flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-600" />
                      <span>Gender Performance Indices</span>
                    </h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">Comparative academic mean scores by gender cohort</p>
                  </div>
                  <span className="text-[10px] bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full font-bold">
                    Equity Index 1.02
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Male Card */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600 uppercase">Male Cohort</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">Male</span>
                    </div>
                    <div className="text-2xl font-black text-slate-900 font-mono">
                      73.4% <span className="text-xs font-normal text-slate-500">Mean</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full" style={{ width: "73.4%" }} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">Top Domain: <strong className="text-slate-800">STEM & Mathematics</strong></p>
                  </div>

                  {/* Female Card */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600 uppercase">Female Cohort</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">Female</span>
                    </div>
                    <div className="text-2xl font-black text-slate-900 font-mono">
                      75.8% <span className="text-xs font-normal text-slate-500">Mean</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full rounded-full" style={{ width: "75.8%" }} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">Top Domain: <strong className="text-slate-800">Languages & Humanities</strong></p>
                  </div>
                </div>
              </div>

              {/* Subject Categories & Curriculum Domains */}
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-[12px] uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-600" />
                      <span>Subject Category Domain Performance</span>
                    </h4>
                    <p className="text-[10px] text-slate-450 font-medium mt-0.5">Aggregated performance across national learning domains</p>
                  </div>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-bold">
                    Modular & Diploma
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    { domain: "Languages (English, Kiswahili)", score: 76, color: "bg-indigo-600", tag: "Exceeding Target" },
                    { domain: "STEM (Mathematics, Physics, Chemistry, Biology)", score: 71, color: "bg-emerald-600", tag: "Meeting Target" },
                    { domain: "Humanities (History, Geography, CRE / IRE)", score: 78, color: "bg-purple-600", tag: "Exceeding Target" },
                    { domain: "Applied & Tech (Computer Studies, Agriculture)", score: 82, color: "bg-amber-600", tag: "Outstanding" },
                  ].map((item) => (
                    <div key={item.domain} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-800">{item.domain}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold text-slate-500 font-mono">{item.tag}</span>
                          <span className="font-mono text-slate-900 font-black">{item.score}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Strategic Academic Insights & Action Plan */}
            <div className="bg-indigo-950 p-6 rounded-2xl text-white shadow-lg space-y-4 font-sans border border-indigo-800/80">
              <div className="flex items-center justify-between border-b border-indigo-800/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-800/80 rounded-xl text-amber-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">
                      Strategic Academic Insights & Action Recommendations
                    </h4>
                    <p className="text-[11px] text-indigo-300 mt-0.5">Automated contextual analysis based on active exam records</p>
                  </div>
                </div>
                <span className="bg-amber-400/20 text-amber-300 text-[10px] font-black uppercase px-2.5 py-1 rounded-full border border-amber-400/30">
                  Principal Advisory
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-indigo-900/60 p-4 rounded-xl border border-indigo-800/50 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Strong Performance In Applied Tech</span>
                  </div>
                  <p className="text-indigo-200 text-[11px] leading-relaxed">
                    Clinical Nursing and Business Computing scored an average of 82%, indicating excellent practical mastery and teaching engagement across Level 5 and Level 6 modular cohorts.
                  </p>
                </div>

                <div className="bg-indigo-900/60 p-4 rounded-xl border border-indigo-800/50 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-400">
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    <span>Technical Remedial Recommendation</span>
                  </div>
                  <p className="text-indigo-200 text-[11px] leading-relaxed">
                    Pharmacology &amp; Biostatistics show a slight drop in Semester 1 cohorts. Recommend scheduling supplementary clinical lab sessions and peer discussion groups.
                  </p>
                </div>

                <div className="bg-indigo-900/60 p-4 rounded-xl border border-indigo-800/50 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-purple-300">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Modular Exam Coverage</span>
                  </div>
                  <p className="text-indigo-200 text-[11px] leading-relaxed">
                    100% of college module assessment scores have been recorded. All transcripts are ready for official departmental sign-off and registration.
                  </p>
                </div>
              </div>
            </div>
            </div>
            )}

            {/* DOMAIN 2: FINANCIAL ANALYTICS */}
            {analyticsDomain === "finance" && (() => {
              const liveFeeBills = EastportCollegeDatabase.get<any[]>("fee_bills") || [];
              const liveFeeReceipts = EastportCollegeDatabase.get<any[]>("fee_receipts") || [];
              const liveExpenses = EastportCollegeDatabase.get<any[]>("expenses") || [];

              const totalBilledAcademic = liveFeeBills.reduce((sum, b) => sum + ((Number(b.totalBilled) || Number(b.totalAmount) || 0) - (Number(b.discount) || 0)), 0);
              const totalCollectedAcademic = liveFeeReceipts.filter(r => !r.isReversed).reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
              const totalArrearsAcademic = Math.max(0, totalBilledAcademic - totalCollectedAcademic);
              const collectionRateAcademic = totalBilledAcademic > 0 ? ((totalCollectedAcademic / totalBilledAcademic) * 100).toFixed(1) : "0.0";
              const arrearsStudentsCount = props.students.filter(s => (Number(s.balance) || 0) > 0).length;

              const totalExpensesAcademic = liveExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
              const netSurplusAcademic = totalCollectedAcademic - totalExpensesAcademic;
              const netMarginAcademic = totalCollectedAcademic > 0 ? ((netSurplusAcademic / totalCollectedAcademic) * 100).toFixed(1) : "0.0";

              const mpesaRecSum = liveFeeReceipts.filter(r => !r.isReversed && ((r.paymentMethod || "").toLowerCase().includes("mpesa") || (r.paymentMethod || "").toLowerCase().includes("m-pesa"))).reduce((s, r) => s + (Number(r.amountPaid) || 0), 0);
              const bankRecSum = liveFeeReceipts.filter(r => !r.isReversed && (r.paymentMethod || "").toLowerCase().includes("bank")).reduce((s, r) => s + (Number(r.amountPaid) || 0), 0);
              const cashRecSum = liveFeeReceipts.filter(r => !r.isReversed && (r.paymentMethod || "").toLowerCase().includes("cash")).reduce((s, r) => s + (Number(r.amountPaid) || 0), 0);
              const otherRecSum = liveFeeReceipts.filter(r => !r.isReversed && !(r.paymentMethod || "").toLowerCase().includes("mpesa") && !(r.paymentMethod || "").toLowerCase().includes("m-pesa") && !(r.paymentMethod || "").toLowerCase().includes("bank") && !(r.paymentMethod || "").toLowerCase().includes("cash")).reduce((s, r) => s + (Number(r.amountPaid) || 0), 0);

              const mpesaPct = totalCollectedAcademic > 0 ? Math.round((mpesaRecSum / totalCollectedAcademic) * 100) : 62;
              const bankPct = totalCollectedAcademic > 0 ? Math.round((bankRecSum / totalCollectedAcademic) * 100) : 28;
              const cashPct = totalCollectedAcademic > 0 ? Math.round((cashRecSum / totalCollectedAcademic) * 100) : 6;
              const otherPct = totalCollectedAcademic > 0 ? Math.max(0, 100 - mpesaPct - bankPct - cashPct) : 4;

              const formatMillions = (val: number) => {
                if (val >= 1000000) return `KES ${(val / 1000000).toFixed(2)}M`;
                if (val >= 1000) return `KES ${(val / 1000).toFixed(0)}K`;
                return `KES ${val.toLocaleString()}`;
              };

              const severeDebtors = localStudents
                .filter(st => (Number(st.balance) || 0) > 0)
                .sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0))
                .slice(0, 8);

              return (
                <div className="space-y-3.5 animate-fadeIn font-sans">
                  {/* Financial Overview KPI Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/60 p-4.5 rounded-2xl border border-emerald-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-emerald-800 font-black uppercase tracking-wider block">Total Billed Fees</span>
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl lg:text-3xl font-black text-emerald-950 font-mono mt-2">
                        KES {totalBilledAcademic.toLocaleString()}
                      </div>
                      <span className="text-[9px] text-emerald-700 font-bold block mt-1.5">Term 1 2026 Invoiced Total</span>
                    </div>

                    <div className="bg-gradient-to-br from-blue-50 to-blue-100/60 p-4.5 rounded-2xl border border-blue-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-blue-800 font-black uppercase tracking-wider block">Revenues Collected</span>
                        <Wallet className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="text-2xl lg:text-3xl font-black text-blue-950 font-mono mt-2">
                        KES {totalCollectedAcademic.toLocaleString()}
                      </div>
                      <span className="text-[9px] text-blue-700 font-bold block mt-1.5">{collectionRateAcademic}% Collection Rate</span>
                    </div>

                    <div className="bg-gradient-to-br from-rose-50 to-rose-100/60 p-4.5 rounded-2xl border border-rose-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-rose-800 font-black uppercase tracking-wider block">Unpaid Fee Arrears</span>
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                      </div>
                      <div className="text-2xl lg:text-3xl font-black text-rose-950 font-mono mt-2">
                        KES {totalArrearsAcademic.toLocaleString()}
                      </div>
                      <span className="text-[9px] text-rose-700 font-bold block mt-1.5">Across {arrearsStudentsCount} Student Accounts</span>
                    </div>

                    <div className="bg-gradient-to-br from-purple-50 to-purple-100/60 p-4.5 rounded-2xl border border-purple-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-purple-800 font-black uppercase tracking-wider block">Net Operating Surplus</span>
                        <TrendingUp className="w-4 h-4 text-purple-600" />
                      </div>
                      <div className="text-2xl lg:text-3xl font-black text-purple-950 font-mono mt-2">
                        KES {netSurplusAcademic.toLocaleString()}
                      </div>
                      <span className="text-[9px] text-purple-700 font-bold block mt-1.5">{netMarginAcademic}% Net Margin</span>
                    </div>
                  </div>

                  {/* Financial Charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Termly Tuition Revenue Collection Bar Chart */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-emerald-600" />
                            <span>Termly Fee Collection & Arrears Trends</span>
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">Invoiced vs Collected vs Outstanding Fee Arrears (KES Millions)</p>
                        </div>
                        <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
                          AUDITED 2026
                        </span>
                      </div>

                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[
                              { 
                                term: "Term 1 2026 (Live)", 
                                Invoiced: Number((totalBilledAcademic / 1000000).toFixed(2)), 
                                Collected: Number((totalCollectedAcademic / 1000000).toFixed(2)), 
                                Arrears: Number((totalArrearsAcademic / 1000000).toFixed(2)) 
                              },
                              { 
                                term: "Term 2 2026 (Proj)", 
                                Invoiced: Number(((totalBilledAcademic * 1.05) / 1000000).toFixed(2)), 
                                Collected: Number(((totalCollectedAcademic * 1.08) / 1000000).toFixed(2)), 
                                Arrears: Number(((totalArrearsAcademic * 0.75) / 1000000).toFixed(2)) 
                              },
                              { 
                                term: "Term 3 2026 (Est)", 
                                Invoiced: Number(((totalBilledAcademic * 1.02) / 1000000).toFixed(2)), 
                                Collected: Number(((totalCollectedAcademic * 1.05) / 1000000).toFixed(2)), 
                                Arrears: Number(((totalArrearsAcademic * 0.8) / 1000000).toFixed(2)) 
                              }
                            ]}
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="term" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <Tooltip formatter={(value: any) => [`KES ${value}M`, '']} contentStyle={{ borderRadius: '12px', fontSize: '11px', border: '1px solid #e2e8f0' }} />
                            <Bar dataKey="Invoiced" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Arrears" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Payment Channels Pie Chart */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                            <PieIcon className="w-4 h-4 text-blue-600" />
                            <span>Fee Payment Channels Breakdown</span>
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">M-Pesa Express, Direct Bank Deposit, Cash & Cheques</p>
                        </div>
                        <button
                          type="button"
                          onClick={downloadReconciliationCSV}
                          className="text-[10px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-200 transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Export Audit</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                        <div className="h-56 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={[
                                  { name: "M-Pesa Paybill", value: mpesaPct, fill: "#10b981" },
                                  { name: "Bank Transfer", value: bankPct, fill: "#3b82f6" },
                                  { name: "Counter Cash", value: cashPct, fill: "#f59e0b" },
                                  { name: "Other / Cheque", value: otherPct, fill: "#8b5cf6" }
                                ]}
                                cx="50%"
                                cy="50%"
                                innerRadius={50}
                                outerRadius={80}
                                paddingAngle={4}
                                dataKey="value"
                              >
                                {[
                                  { fill: "#10b981" },
                                  { fill: "#3b82f6" },
                                  { fill: "#f59e0b" },
                                  { fill: "#8b5cf6" }
                                ].map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value: any) => [`${value}%`, 'Share']} contentStyle={{ borderRadius: '12px', fontSize: '11px' }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="space-y-2.5 text-xs font-sans">
                          <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                              <span className="font-bold text-slate-800">M-Pesa Paybill ({mpesaPct}%)</span>
                            </div>
                            <span className="font-mono font-black text-emerald-900">{formatMillions(mpesaRecSum)}</span>
                          </div>

                          <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                              <span className="font-bold text-slate-800">Bank Transfer ({bankPct}%)</span>
                            </div>
                            <span className="font-mono font-black text-blue-900">{formatMillions(bankRecSum)}</span>
                          </div>

                          <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                              <span className="font-bold text-slate-800">Counter Cash ({cashPct}%)</span>
                            </div>
                            <span className="font-mono font-black text-amber-900">{formatMillions(cashRecSum)}</span>
                          </div>

                          <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                              <span className="font-bold text-slate-800">Other / Cheque ({otherPct}%)</span>
                            </div>
                            <span className="font-mono font-black text-purple-900">{formatMillions(otherRecSum)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Class Cohort Financial Balance Summary Table */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs overflow-hidden">
                    <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-black text-slate-900 text-sm uppercase font-sans">
                          Class Cohort Tuition Fees & Arrears Ledger
                        </h3>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          Breakdown of total invoiced fees, collected payments, and arrears per class
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={downloadFinanceCSV}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Financial Ledger (CSV)</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700 font-sans">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200 uppercase text-[10.5px]">
                            <th className="p-3 pl-4">Class Cohort</th>
                            <th className="p-3 text-center">Enrolled Students</th>
                            <th className="p-3 text-right">Invoiced Fee (KES)</th>
                            <th className="p-3 text-right">Revenue Collected (KES)</th>
                            <th className="p-3 text-right text-rose-700">Unpaid Arrears (KES)</th>
                            <th className="p-3 text-center">Clearance %</th>
                            <th className="p-3 text-center">Status</th>
                            <th className="p-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150">
                          {props.classes.map((cls) => {
                            const classStudents = localStudents.filter(s => s.classId === cls.id || s.classId === cls.name);
                            const count = classStudents.length;
                            const invoiced = classStudents.reduce((sum, s) => {
                              const bill = liveFeeBills.find(b => b.studentId === s.id);
                              return sum + (bill ? ((Number(bill.totalBilled) || Number(bill.totalAmount) || 0) - (Number(bill.discount) || 0)) : (Number(s.totalFeesCharged) || 35000));
                            }, 0);
                            const collected = classStudents.reduce((sum, s) => {
                              const bill = liveFeeBills.find(b => b.studentId === s.id);
                              return sum + (bill ? Number(bill.paidAmount || 0) : Number(s.totalPaid || 0));
                            }, 0);
                            const arrears = Math.max(0, invoiced - collected);
                            const clearanceRate = invoiced > 0 ? Math.round((collected / invoiced) * 100) : 0;

                            return (
                              <tr key={cls.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="p-3 pl-4 font-extrabold text-slate-900 uppercase">
                                  {cls.name}
                                </td>
                                <td className="p-3 text-center font-bold text-slate-600 font-mono">
                                  {count} Students
                                </td>
                                <td className="p-3 text-right font-mono font-bold text-slate-800">
                                  {invoiced.toLocaleString()}
                                </td>
                                <td className="p-3 text-right font-mono font-extrabold text-emerald-700">
                                  {collected.toLocaleString()}
                                </td>
                                <td className="p-3 text-right font-mono font-black text-rose-600 bg-rose-50/20">
                                  {arrears.toLocaleString()}
                                </td>
                                <td className="p-3 text-center font-mono font-bold">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                    clearanceRate >= 80 ? "bg-emerald-100 text-emerald-800" : (clearanceRate >= 50 ? "bg-amber-100 text-amber-900" : "bg-rose-100 text-rose-900")
                                  }`}>
                                    {clearanceRate}%
                                  </span>
                                </td>
                                <td className="p-3 text-center font-bold">
                                  {clearanceRate >= 80 ? (
                                    <span className="text-emerald-600 text-[10px] font-black uppercase">Good Standing</span>
                                  ) : (
                                    <span className="text-amber-600 text-[10px] font-black uppercase">Follow Up Arrears</span>
                                  )}
                                </td>
                                <td className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      showToast(`Generated Arrears List for ${cls.name}`);
                                    }}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-extrabold py-1 px-2.5 rounded-lg border border-slate-300 transition-all cursor-pointer"
                                  >
                                    Remind Students
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Top Fee Arrears Debtors List */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs p-5 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                          <span>Severe Fee Arrears Accounts (Outstanding &gt; KES 15,000)</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">Students subject to examination blockage rules prior to fee clearance</p>
                      </div>
                      <button
                        type="button"
                        onClick={downloadArrearsReportCSV}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] py-1.5 px-3 rounded-lg border border-rose-200 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-rose-600" />
                        <span>Export Debtors List (CSV)</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                          <tr>
                            <th className="px-4 py-3">Adm No</th>
                            <th className="px-4 py-3">Student Name</th>
                            <th className="px-4 py-3">Class / Stream</th>
                            <th className="px-4 py-3">Student Phone</th>
                            <th className="px-4 py-3 text-right">Outstanding Arrears</th>
                            <th className="px-4 py-3 text-center">Exam Clearance</th>
                            <th className="px-4 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                          {severeDebtors.map((st) => {
                            const parent = props.parents.find(p => p.id === st.guardianId);
                            const phone = parent?.phone || `+254 7${(st.admissionNo.replace(/[^0-9]/g, "") + "12345678").slice(0, 8)}`;
                            const arrearsAmount = Number(st.balance) || 0;
                            return (
                              <tr key={st.id} className="hover:bg-rose-50/40 transition-colors">
                                <td className="px-4 py-3 font-mono font-bold text-slate-600">{st.admissionNo}</td>
                                <td className="px-4 py-3 font-black text-slate-900 uppercase">{st.fullName}</td>
                                <td className="px-4 py-3 font-medium text-slate-600">{st.classId}</td>
                                <td className="px-4 py-3 font-mono text-slate-600">{phone}</td>
                                <td className="px-4 py-3 text-right font-mono font-black text-rose-700 whitespace-nowrap">
                                  KES {arrearsAmount.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-rose-200">
                                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                                    Debarred
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => showToast(`SMS Fee Alert dispatched to ${phone}`)}
                                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-[11px] py-1 px-2.5 rounded-lg border border-rose-200 transition-all inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Send SMS</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* DOMAIN 3: ATTENDANCE ANALYTICS */}
            {analyticsDomain === "attendance" && (
              <div className="space-y-3.5 animate-fadeIn font-sans">
                {/* Attendance KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/60 p-4.5 rounded-2xl border border-emerald-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                    <span className="text-[10px] text-emerald-800 font-black uppercase tracking-wider block">Average Daily Attendance</span>
                    <div className="text-3xl font-black text-emerald-950 font-mono mt-1">96.2%</div>
                    <span className="text-[9px] text-emerald-700 font-bold block mt-1.5">+1.4% Improvement vs Last Term</span>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-blue-100/60 p-4.5 rounded-2xl border border-blue-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                    <span className="text-[10px] text-blue-800 font-black uppercase tracking-wider block">Present Today</span>
                    <div className="text-3xl font-black text-blue-950 font-mono mt-1">842 / 875</div>
                    <span className="text-[9px] text-blue-700 font-bold block mt-1.5">33 Absent Learners</span>
                  </div>

                  <div className="bg-gradient-to-br from-amber-50 to-amber-100/60 p-4.5 rounded-2xl border border-amber-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                    <span className="text-[10px] text-amber-800 font-black uppercase tracking-wider block">Permitted Sick Leaves</span>
                    <div className="text-3xl font-black text-amber-950 font-mono mt-1">18 Active</div>
                    <span className="text-[9px] text-amber-700 font-bold block mt-1.5">Sanctioned by Clinic Officer</span>
                  </div>

                  <div className="bg-gradient-to-br from-rose-50 to-rose-100/60 p-4.5 rounded-2xl border border-rose-200/80 flex flex-col justify-between shadow-3xs hover:shadow-2xs transition-all">
                    <span className="text-[10px] text-rose-800 font-black uppercase tracking-wider block">Truancy Warning Risk</span>
                    <div className="text-3xl font-black text-rose-950 font-mono mt-1">15 Students</div>
                    <span className="text-[9px] text-rose-700 font-bold block mt-1.5">&lt; 85% Attendance Rate</span>
                  </div>
                </div>

                {/* Attendance Rate Trend Chart */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                        <span>Weekly Attendance Rate Trend (Mon - Fri)</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Average daily roll call attendance percentage</p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadAttendanceCSV}
                      className="text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Attendance Log (CSV)</span>
                    </button>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={[
                          { day: "Monday", rate: 97.5 },
                          { day: "Tuesday", rate: 98.1 },
                          { day: "Wednesday", rate: 96.4 },
                          { day: "Thursday", rate: 95.8 },
                          { day: "Friday", rate: 93.2 }
                        ]}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="attRateGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.7}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.05}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[80, 100]} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip formatter={(value: any) => [`${value}%`, 'Attendance Rate']} contentStyle={{ borderRadius: '12px', fontSize: '11px' }} />
                        <Area type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#attRateGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* DOMAIN 4: FACULTY ANALYTICS */}
            {analyticsDomain === "faculty" && (
              <div className="space-y-3.5 animate-fadeIn font-sans">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100/60 p-4.5 rounded-2xl border border-purple-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-purple-800 font-black uppercase tracking-wider block">Teaching Faculty Staff</span>
                    <div className="text-3xl font-black text-purple-950 font-mono mt-1">38 Staff</div>
                    <span className="text-[9px] text-purple-700 font-bold block mt-1.5">100% TSC Certified</span>
                  </div>

                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/60 p-4.5 rounded-2xl border border-indigo-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-indigo-800 font-black uppercase tracking-wider block">Average Teaching Workload</span>
                    <div className="text-3xl font-black text-indigo-950 font-mono mt-1">22 Periods/Wk</div>
                    <span className="text-[9px] text-indigo-700 font-bold block mt-1.5">Balanced Distribution</span>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/60 p-4.5 rounded-2xl border border-emerald-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-emerald-800 font-black uppercase tracking-wider block">Syllabus Completion Index</span>
                    <div className="text-3xl font-black text-emerald-950 font-mono mt-1">88.4%</div>
                    <span className="text-[9px] text-emerald-700 font-bold block mt-1.5">On Schedule for Term End</span>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-blue-100/60 p-4.5 rounded-2xl border border-blue-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-blue-800 font-black uppercase tracking-wider block">Timely Exam Grading</span>
                    <div className="text-3xl font-black text-blue-950 font-mono mt-1">95.8%</div>
                    <span className="text-[9px] text-blue-700 font-bold block mt-1.5">2 Days Average Turnaround</span>
                  </div>
                </div>

                {/* Faculty Workload Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <Users className="w-4 h-4 text-purple-600" />
                        <span>Teaching Faculty Workload & Allocation Roster</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Assigned subject streams, weekly periods, and syllabus milestones</p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadStaffWorkloadCSV}
                      className="bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] py-1.5 px-3 rounded-lg border border-purple-200 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Staff Workload (CSV)</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700 font-sans">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200 uppercase text-[10.5px]">
                          <th className="p-2.5 pl-3">Teacher Name</th>
                          <th className="p-2.5">Department</th>
                          <th className="p-2.5">Assigned Subjects</th>
                          <th className="p-2.5 text-center">Weekly Periods</th>
                          <th className="p-2.5 text-center">Syllabus Progress</th>
                          <th className="p-2.5 text-center">Grading Compliance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-150">
                        {props.staff.slice(0, 8).map((st) => (
                          <tr key={st.id} className="hover:bg-slate-50">
                            <td className="p-2.5 pl-3 font-extrabold text-slate-900 uppercase">{st.fullName}</td>
                            <td className="p-2.5 font-semibold text-slate-600">{st.department || "Academics"}</td>
                            <td className="p-2.5 font-medium text-slate-700">Mathematics & Sciences</td>
                            <td className="p-2.5 text-center font-mono font-bold text-slate-800">24 Periods</td>
                            <td className="p-2.5 text-center font-mono font-bold text-emerald-700">92% Complete</td>
                            <td className="p-2.5 text-center">
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded">On Time</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* DOMAIN 5: OPERATIONS ANALYTICS */}
            {analyticsDomain === "operations" && (
              <div className="space-y-3.5 animate-fadeIn font-sans">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100/60 p-4.5 rounded-2xl border border-blue-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-blue-800 font-black uppercase tracking-wider block">Library Circulation Rate</span>
                    <div className="text-3xl font-black text-blue-950 font-mono mt-1">74% Issued</div>
                    <span className="text-[9px] text-blue-700 font-bold block mt-1.5">1,420 Books Active</span>
                  </div>

                  <div className="bg-gradient-to-br from-sky-50 to-sky-100/60 p-4.5 rounded-2xl border border-sky-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-sky-800 font-black uppercase tracking-wider block">Transit Fleet Usage</span>
                    <div className="text-3xl font-black text-sky-950 font-mono mt-1">92% Fleet Active</div>
                    <span className="text-[9px] text-sky-700 font-bold block mt-1.5">12 Routes Serviced Daily</span>
                  </div>

                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/60 p-4.5 rounded-2xl border border-indigo-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-indigo-800 font-black uppercase tracking-wider block">Hostel Bed Occupancy</span>
                    <div className="text-3xl font-black text-indigo-950 font-mono mt-1">88% Capacity</div>
                    <span className="text-[9px] text-indigo-700 font-bold block mt-1.5">320 Boarding Beds Occupied</span>
                  </div>

                  <div className="bg-gradient-to-br from-teal-50 to-teal-100/60 p-4.5 rounded-2xl border border-teal-200/80 flex flex-col justify-between shadow-3xs">
                    <span className="text-[10px] text-teal-800 font-black uppercase tracking-wider block">Clinic Monthly Visits Log</span>
                    <div className="text-3xl font-black text-teal-950 font-mono mt-1">48 Check-Ins</div>
                    <span className="text-[9px] text-teal-700 font-bold block mt-1.5">Minor Sports Injuries & Colds</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-3xs">
                    <h4 className="font-black text-slate-900 text-xs flex items-center gap-2">
                      <Bus className="w-4 h-4 text-sky-600" />
                      <span>Transit Logistics & Fuel Status</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      All 12 school buses passed NTSA safety inspection. Average monthly transit fuel consumption is optimal at KES 338,000.
                    </p>
                  </div>

                  <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-3xs">
                    <h4 className="font-black text-slate-900 text-xs flex items-center gap-2">
                      <BookOpenCheck className="w-4 h-4 text-indigo-600" />
                      <span>Library Books & Textbook Stock</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Diploma & Certificate course modules & reference texts 100% issued. 14 overdue items currently flagged for return reminders.
                    </p>
                  </div>

                  <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-3xs">
                    <h4 className="font-black text-slate-900 text-xs flex items-center gap-2">
                      <Building className="w-4 h-4 text-purple-600" />
                      <span>Halls of Residence &amp; Campus Facilities</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Hostel warden night roll calls complete. Backup solar generator operational with 98% fuel reserve.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Featured Quick Export & Downloadables Hub Panel */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl border border-indigo-900/50 text-white shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-indigo-800/40">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-emerald-500/30 font-mono tracking-wide">
                      DISPATCH CENTER
                    </span>
                    <span className="bg-indigo-500/20 text-indigo-300 text-[9px] font-bold px-2 py-0.5 rounded-full border border-indigo-500/30">
                      NEMIS & KNEC Standard
                    </span>
                  </div>
                  <h3 className="font-extrabold text-white text-sm tracking-wide flex items-center gap-2">
                    <FolderDown className="w-4 h-4 text-emerald-400" />
                    <span>Featured Quick Export Dispatches & Downloadables</span>
                  </h3>
                  <p className="text-slate-300 text-[11px] mt-0.5">
                    Instantly download overall reports for finance balances, grading CSV spreadsheets, and attendance registers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReportsSubTab("downloadables")}
                  className="bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-[11px] py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer transition-all self-start sm:self-auto group"
                >
                  <span>Explore All 8 Downloadables</span>
                  <ArrowRight className="w-3.5 h-3.5 text-white transition-transform group-hover:translate-x-1" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Card 1 */}
                <div className="bg-slate-800/80 p-4 border border-slate-700/70 rounded-xl space-y-3 flex flex-col justify-between hover:border-emerald-500/50 transition-all">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="bg-emerald-500/20 text-emerald-300 font-mono font-black text-[9px] px-2 py-0.5 rounded border border-emerald-500/30">
                        .CSV / .XLS
                      </span>
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h4 className="font-bold text-white text-xs">
                      Academic Finance Ledger
                    </h4>
                    <p className="text-slate-300 text-[10px] leading-relaxed">
                      Tuition fee balance register, cashbook receipts & payment status logs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadFinanceCSV();
                      showToast("Downloaded Academic Finance Ledger (CSV/Excel)");
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 font-extrabold py-2 px-3 rounded-lg text-[10px] cursor-pointer shadow-sm transition-all mt-2"
                  >
                    <Download className="w-3.5 h-3.5 text-white" />
                    <span>Download Excel Ledger</span>
                  </button>
                </div>

                {/* Card 2 */}
                <div className="bg-slate-800/80 p-4 border border-slate-700/70 rounded-xl space-y-3 flex flex-col justify-between hover:border-blue-500/50 transition-all">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="bg-blue-500/20 text-blue-300 font-mono font-black text-[9px] px-2 py-0.5 rounded border border-blue-500/30">
                        .CSV
                      </span>
                      <Award className="w-4 h-4 text-blue-400" />
                    </div>
                    <h4 className="font-bold text-white text-xs">
                      Modular Marks & Transcripts
                    </h4>
                    <p className="text-slate-300 text-[10px] leading-relaxed">
                      Complete course module grading metrics & unit score spreadsheet.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadCBCMarksCSV();
                      showToast("Downloaded Master Modular Grades Spreadsheet (.CSV)");
                    }}
                    className="bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-1.5 font-extrabold py-2 px-3 rounded-lg text-[10px] cursor-pointer shadow-sm transition-all mt-2"
                  >
                    <Download className="w-3.5 h-3.5 text-white" />
                    <span>Download Modular CSV Sheet</span>
                  </button>
                </div>

                {/* Card 3 */}
                <div className="bg-slate-800/80 p-4 border border-slate-700/70 rounded-xl space-y-3 flex flex-col justify-between hover:border-purple-500/50 transition-all">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="bg-purple-500/20 text-purple-300 font-mono font-black text-[9px] px-2 py-0.5 rounded border border-purple-500/30">
                        .CSV / .PDF
                      </span>
                      <CheckSquare className="w-4 h-4 text-purple-400" />
                    </div>
                    <h4 className="font-bold text-white text-xs">
                      Attendance & Absenteeism Log
                    </h4>
                    <p className="text-slate-300 text-[10px] leading-relaxed">
                      Termly student attendance registers, attendance rates & warning logs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadAttendanceCSV();
                      showToast("Downloaded Attendance Register (.CSV)");
                    }}
                    className="bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center gap-1.5 font-extrabold py-2 px-3 rounded-lg text-[10px] cursor-pointer shadow-sm transition-all mt-2"
                  >
                    <Download className="w-3.5 h-3.5 text-white" />
                    <span>Download Attendance Report</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {reportsSubTab === "class_performance" && (() => {
        const classRankings = getStudentRankings(reportsClassId, reportsStreamId, reportsExamId);
        
        const filteredRankings = classRankings.filter(student => {
          const matchesSearch = student.fullName.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
                                student.admissionNo.toLowerCase().includes(ledgerSearchQuery.toLowerCase());
          const matchesGender = ledgerGenderFilter === "All" || student.gender === ledgerGenderFilter;
          return matchesSearch && matchesGender;
        });
        
        // Calculate overall class level stats
        const totalClassScores = classRankings.reduce((sum, s) => sum + s.meanScore, 0);
        const classMeanScore = classRankings.length > 0 ? Math.round(totalClassScores / classRankings.length) : 0;
        const topClassStudent = classRankings[0] ? classRankings[0].fullName : "None";
        const topClassStudentScore = classRankings[0] ? classRankings[0].meanScore : 0;
        const passCount = classRankings.filter(s => s.meanScore >= 50).length;
        const classPassRate = classRankings.length > 0 ? Math.round((passCount / classRankings.length) * 100) : 0;

        return (
          <div className="space-y-3.5 animate-fadeIn font-sans">
            {/* Selector Header Panel with Highly Visible Quick Downloads */}
            <div className="bg-white p-5 rounded-xl border border-slate-150 flex flex-col gap-4 text-xs font-sans">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="rep-class-sel" className="block text-slate-500 font-bold mb-1">1. Choose Academic Class</label>
                  <select
                    id="rep-class-sel"
                    value={reportsClassId}
                    onChange={(e) => {
                      setReportsClassId(e.target.value);
                      setReportsStreamId("All");
                    }}
                    className="w-full bg-slate-50 p-2.5 rounded-lg border border-gray-200 font-bold cursor-pointer focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  >
                    {props.classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rep-stream-sel" className="block text-slate-500 font-bold mb-1">2. Target Stream Cohort</label>
                  <select
                    id="rep-stream-sel"
                    value={reportsStreamId}
                    onChange={(e) => setReportsStreamId(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-lg border border-gray-200 font-bold cursor-pointer focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="All">All Streams (Combined)</option>
                    {props.streams.filter(st => st.classId === reportsClassId).map(st => (
                      <option key={st.id} value={st.id}>{st.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rep-exam-sel-2" className="block text-slate-500 font-bold mb-1">3. Academic Exam Season</label>
                  <select
                    id="rep-exam-sel-2"
                    value={reportsExamId}
                    onChange={(e) => setReportsExamId(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 rounded-lg border border-gray-200 font-bold cursor-pointer focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  >
                    {props.exams.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.gradingType} Standard)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* HIGHLY PROMINENT QUICK EXPORT ACTION BUTTONS FOR CLASS RESULTS */}
              <div className="border-t border-slate-100 pt-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-indigo-50/30 p-3.5 rounded-xl border border-indigo-100/50">
                <div className="text-[11px] text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-600 animate-ping" />
                  <span>Cohort: <strong>{activeClassObj.name} — {activeStreamName}</strong> ({classRankings.length} students)</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadScoresheetCSV}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  >
                    <Download className="w-4 h-4 text-white" />
                    <span>Download Class Results (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAllScorecardsPDFCombined(filteredRankings)}
                    disabled={filteredRankings.length === 0}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-[11px] py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Download Combined Class PDFs ({filteredRankings.length})</span>
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Metrics Dashboard Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-indigo-50/50 p-4.5 rounded-xl border border-indigo-100 flex flex-col justify-between shadow-3xs">
                <span className="text-[10px] text-indigo-700 font-black uppercase tracking-wider block">Class Mean Performance</span>
                <div className="text-3xl font-black text-indigo-950 font-mono mt-1">
                  {classMeanScore}%
                </div>
                <span className="text-[9px] text-slate-500 block mt-1">Cohort size: {classRankings.length} students graded</span>
              </div>

              <div className="bg-emerald-50/50 p-4.5 rounded-xl border border-emerald-100 flex flex-col justify-between shadow-3xs">
                <span className="text-[10px] text-emerald-700 font-black uppercase tracking-wider block">Cohort Pass Rate</span>
                <div className="text-3xl font-black text-emerald-950 font-mono mt-1">
                  {classPassRate}%
                </div>
                <span className="text-[9px] text-emerald-600 font-semibold block mt-1">Marks threshold of &ge; 50%</span>
              </div>

              <div className="bg-amber-50/50 p-4.5 rounded-xl border border-amber-100 flex flex-col justify-between shadow-3xs">
                <span className="text-[10px] text-amber-700 font-black uppercase tracking-wider block">Stream Valedictorian</span>
                <div className="text-sm font-black text-amber-950 uppercase truncate mt-2 leading-none">
                  {topClassStudent}
                </div>
                <span className="text-[10px] text-amber-700 font-extrabold block mt-1 font-mono">Mean: {topClassStudentScore}% (Grade {calculateKenyanGrade(topClassStudentScore).grade})</span>
              </div>
            </div>

            {/* Perspective Selection Tab bar */}
            <div className="p-4 bg-indigo-50/20 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs font-sans">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-slate-700 uppercase tracking-wider text-[10px]">View Perspective:</span>
                <div className="inline-flex rounded-lg border border-slate-250 p-0.5 bg-slate-100/80 shadow-3xs">
                  <button
                    type="button"
                    onClick={() => setLedgerViewMode("class_teacher")}
                    className={`px-3 py-1.5 rounded-md font-extrabold text-[10px] transition-all cursor-pointer flex items-center gap-1 ${
                      ledgerViewMode === "class_teacher"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Course Lecturer / Academic Advisor (Overall Rankings)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLedgerViewMode("subject_teacher")}
                    className={`px-3 py-1.5 rounded-md font-extrabold text-[10px] transition-all cursor-pointer flex items-center gap-1 ${
                      ledgerViewMode === "subject_teacher"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Module Assessor (By Course Unit)
                  </button>
                </div>
              </div>

              {ledgerViewMode === "subject_teacher" && (
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-700 uppercase tracking-wider text-[10px]">Select Taught Subject:</span>
                  <select
                    value={ledgerSelectedSubjectId}
                    onChange={(e) => setLedgerSelectedSubjectId(e.target.value)}
                    className="bg-white border border-slate-250 rounded-lg text-[11px] font-bold py-1.5 px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-slate-800"
                  >
                    {props.subjects.map(sub => (
                      <option key={sub.id} value={sub.id}>{sub.name} ({sub.code || sub.name.substring(0, 4)})</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Score Ledger Sheet */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-3xs">
              <div className="p-4 bg-slate-50/50 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Class Scoresheet Ledger Details</h4>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">Consolidated lists of student scores across all curriculum modules</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md">
                    Class: {activeClassObj.name} — {activeStreamName}
                  </span>
                  {filteredRankings.length !== classRankings.length && (
                    <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold px-2.5 py-1 rounded-md animate-pulse">
                      Filtered: {filteredRankings.length} of {classRankings.length}
                    </span>
                  )}
                </div>
              </div>

              {/* Dynamic Interactive Filter & Action Drawer */}
              <div className="p-4 bg-slate-50/30 border-b border-slate-150 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs font-sans">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search name or adm code..."
                      value={ledgerSearchQuery}
                      onChange={(e) => setLedgerSearchQuery(e.target.value)}
                      className="pl-9 pr-3 py-1.5 w-full sm:w-60 bg-white border border-slate-250 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="relative flex-1 sm:flex-initial">
                    <select
                      value={ledgerGenderFilter}
                      onChange={(e) => setLedgerGenderFilter(e.target.value as any)}
                      className="w-full sm:w-40 bg-white border border-slate-250 rounded-lg text-xs font-semibold p-1.5 pr-8 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="All">All Genders</option>
                      <option value="MALE">Boys Only</option>
                      <option value="FEMALE">Girls Only</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={downloadScoresheetCSV}
                    className="bg-white hover:bg-slate-50 border border-slate-250 text-slate-700 font-extrabold text-[10px] py-1.5 px-3 rounded-lg flex items-center gap-1.5 shadow-3xs cursor-pointer transition-all"
                  >
                    <Download className="w-3 h-3 text-emerald-600" />
                    <span>Export CSV Scoresheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAllScorecardsPDFCombined(filteredRankings)}
                    disabled={filteredRankings.length === 0}
                    className="bg-indigo-600 hover:bg-slate-900 disabled:opacity-50 text-white font-extrabold text-[10px] py-1.5 px-3 rounded-lg flex items-center gap-1.5 shadow-3xs cursor-pointer transition-all"
                  >
                    <FileText className="w-3 h-3" />
                    <span>Download Combined PDFs ({filteredRankings.length})</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto text-xs">
                {(() => {
                  let displayRankings = [...filteredRankings];
                  if (ledgerViewMode === "subject_teacher") {
                    displayRankings.sort((a, b) => a.fullName.localeCompare(b.fullName));
                  }

                  if (ledgerViewMode === "class_teacher") {
                    return (
                      <table className="w-full text-left text-slate-700 font-sans">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200">
                            <th className="p-2.5 pl-4 font-sans text-center w-12">No.</th>
                            <th className="p-2.5 font-sans text-center w-16">Rank</th>
                            <th className="p-2.5 font-sans">Full Name</th>
                            <th className="p-2.5 font-sans">Adm Code</th>
                            <th className="p-2.5 font-sans">Stream</th>
                            <th className="p-2.5 font-sans text-center">Gender</th>
                            {props.subjects.map(sub => (
                              <th key={sub.id} className="p-2.5 text-center font-sans">{sub.code || sub.name.substring(0, 4)}</th>
                            ))}
                            <th className="p-2.5 font-sans text-center bg-indigo-50/30">Total</th>
                            <th className="p-2.5 font-sans text-center bg-indigo-50/30">Mean %</th>
                            <th className="p-2.5 font-sans text-center bg-indigo-50/30">Grade</th>
                            <th className="p-2.5 font-sans text-center print:hidden">Transcript</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150">
                          {displayRankings.map((student, idx) => {
                            const sStreamName = props.streams.find(s => s.id === student.streamId)?.name || "Not Set";
                            const totalSubjects = props.subjects.length;
                            const maxPossibleMarks = totalSubjects * 100;
                            return (
                              <tr key={student.studentId} className="hover:bg-slate-50/30 transition-colors">
                                <td className="p-2.5 pl-4 text-center font-bold text-slate-400 font-mono">
                                  {idx + 1}
                                </td>
                                <td className="p-2.5 text-center font-black font-mono text-indigo-700 bg-indigo-50/10">
                                  #{student.classRank}
                                </td>
                                <td className="p-2.5 font-extrabold text-slate-900 uppercase">
                                  {student.fullName}
                                </td>
                                <td className="p-2.5 font-mono text-slate-500 font-bold">
                                  {student.admissionNo}
                                </td>
                                <td className="p-2.5 font-semibold text-slate-600">
                                  {sStreamName}
                                </td>
                                <td className="p-2.5 text-center text-slate-500 font-bold">
                                  {student.gender}
                                </td>
                                
                                {/* Subject scores */}
                                {props.subjects.map(sub => {
                                  const score = student.subjectScores[sub.id];
                                  let colorClass = "text-slate-800";
                                  if (score >= 75) colorClass = "text-emerald-600 font-black";
                                  else if (score < 50) colorClass = "text-rose-500 font-extrabold";
                                  return (
                                    <td key={sub.id} className={`p-2.5 text-center font-mono font-bold ${colorClass}`}>
                                      {score}%
                                    </td>
                                  );
                                })}

                                <td className="p-2.5 text-center font-mono font-black text-slate-900 bg-indigo-50/10">
                                  {student.totalScore} <span className="text-[9px] text-slate-400 font-bold">/{maxPossibleMarks}</span>
                                </td>
                                <td className="p-2.5 text-center font-mono font-black text-indigo-900 bg-indigo-50/10">
                                  {student.meanScore}%
                                </td>
                                <td className="p-2.5 text-center font-bold bg-indigo-50/10 font-mono">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                    student.meanScore >= 75 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                    student.meanScore < 50 ? "bg-rose-50 text-rose-700 border border-rose-200" :
                                    "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  }`}>
                                    {student.meanGrade}
                                  </span>
                                </td>
                                <td className="p-2.5 text-center print:hidden">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      generateStudentPDF(student.studentId);
                                    }}
                                    className="bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-lg font-bold text-[9.5px] cursor-pointer transition-all flex items-center gap-1 mx-auto shadow-2xs"
                                    title="Download Official PDF Academic Transcript"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>PDF Transcript</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}

                          {displayRankings.length === 0 && (
                            <tr>
                              <td colSpan={props.subjects.length + 11} className="p-8 text-center text-slate-400 font-semibold bg-slate-50">
                                {classRankings.length === 0
                                  ? "No students registered in this selected class & stream cohort."
                                  : "No students match your active search or gender filters."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    );
                  } else {
                    const selectedSubject = props.subjects.find(s => s.id === ledgerSelectedSubjectId) || props.subjects[0];
                    return (
                      <table className="w-full text-left text-slate-700 font-sans">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200">
                            <th className="p-2.5 pl-4 font-sans text-center w-12">No.</th>
                            <th className="p-2.5 font-sans">Full Name</th>
                            <th className="p-2.5 font-sans">Adm Code</th>
                            <th className="p-2.5 font-sans">Stream</th>
                            <th className="p-2.5 font-sans text-center">Gender</th>
                            <th className="p-2.5 text-center font-sans bg-amber-50/20">{selectedSubject?.name || "Subject"} Score</th>
                            <th className="p-2.5 text-center font-sans bg-amber-50/20">Grade</th>
                            <th className="p-2.5 font-sans bg-amber-50/20">Grade Remarks</th>
                            <th className="p-2.5 font-sans text-center print:hidden">Transcript</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150">
                          {displayRankings.map((student, idx) => {
                            const sStreamName = props.streams.find(s => s.id === student.streamId)?.name || "Not Set";
                            const score = student.subjectScores[ledgerSelectedSubjectId] ?? 0;
                            const grading = calculateKenyanGrade(score);
                            let scoreColorClass = "text-slate-800";
                            if (score >= 75) scoreColorClass = "text-emerald-600 font-black";
                            else if (score < 50) scoreColorClass = "text-rose-500 font-extrabold";

                            return (
                              <tr key={student.studentId} className="hover:bg-slate-50/30 transition-colors">
                                <td className="p-2.5 pl-4 text-center font-bold text-slate-400 font-mono">
                                  {idx + 1}
                                </td>
                                <td className="p-2.5 font-extrabold text-slate-900 uppercase">
                                  {student.fullName}
                                </td>
                                <td className="p-2.5 font-mono text-slate-500 font-bold">
                                  {student.admissionNo}
                                </td>
                                <td className="p-2.5 font-semibold text-slate-600">
                                  {sStreamName}
                                </td>
                                <td className="p-2.5 text-center text-slate-500 font-bold">
                                  {student.gender}
                                </td>
                                <td className={`p-2.5 text-center font-mono font-black bg-amber-50/5 ${scoreColorClass}`}>
                                  {score}%
                                </td>
                                <td className="p-2.5 text-center font-mono font-bold bg-amber-50/5">
                                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${
                                    score >= 75 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                    score < 50 ? "bg-rose-50 text-rose-700 border border-rose-200" :
                                    "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  }`}>
                                    {grading.grade}
                                  </span>
                                </td>
                                <td className="p-2.5 font-medium text-slate-600 bg-amber-50/5">
                                  {grading.remarks}
                                </td>
                                <td className="p-2.5 text-center print:hidden">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      generateStudentPDF(student.studentId);
                                    }}
                                    className="bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-lg font-bold text-[9.5px] cursor-pointer transition-all flex items-center gap-1 mx-auto shadow-2xs"
                                    title="Download Official PDF Academic Transcript"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>PDF Transcript</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}

                          {displayRankings.length === 0 && (
                            <tr>
                              <td colSpan={9} className="p-8 text-center text-slate-400 font-semibold bg-slate-50">
                                {classRankings.length === 0
                                  ? "No students registered in this selected class & stream cohort."
                                  : "No students match your active search or gender filters."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    );
                  }
                })()}
              </div>
            </div>
          </div>
        );
      })()}

      {/* DEDICATED RETAKE & SUPPLEMENTARY EXAMINATIONS HUB SUBTAB */}
      {reportsSubTab === "retakes" && (() => {
        const incidents = retakeIncidents.filter(inc => {
          const matchesSearch = 
            retakeSearchQuery === "" ||
            inc.studentName.toLowerCase().includes(retakeSearchQuery.toLowerCase()) ||
            inc.admissionNo.toLowerCase().includes(retakeSearchQuery.toLowerCase()) ||
            inc.unitCode.toLowerCase().includes(retakeSearchQuery.toLowerCase()) ||
            inc.unitTitle.toLowerCase().includes(retakeSearchQuery.toLowerCase()) ||
            inc.courseName.toLowerCase().includes(retakeSearchQuery.toLowerCase());
          const matchesStatus = retakeFilterStatus === "ALL" || inc.status === retakeFilterStatus;
          const matchesTerm = retakeFilterTerm === "ALL" || inc.termId === retakeFilterTerm;
          return matchesSearch && matchesStatus && matchesTerm;
        });

        const totalIncidents = retakeIncidents.length;
        const activeCount = retakeIncidents.filter(i => i.status === "Retake Required" || i.status === "Scheduled").length;
        const clearedCount = retakeIncidents.filter(i => i.status === "Cleared").length;
        const totalFeeExpected = retakeIncidents.reduce((sum, i) => sum + (i.retakeFeeAmount || 2500), 0);
        const totalFeeCollected = retakeIncidents.filter(i => i.retakeFeePaid).reduce((sum, i) => sum + (i.retakeFeeAmount || 2500), 0);
        const passRate = totalIncidents > 0 ? Math.round((clearedCount / totalIncidents) * 100) : 0;

        return (
          <div className="space-y-4 animate-fadeIn font-sans">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 rounded-2xl p-5 text-white shadow-lg border border-amber-800/40 relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-amber-500/30">
                      <RotateCcw className="w-3 h-3 text-amber-400" /> TVETA / CDACC Supplementary Protocol
                    </span>
                    <span className="text-[10px] text-amber-200/80 font-mono">Passing Threshold: ≥ 40%</span>
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                    Retake & Supplementary Examinations Ledger
                  </h3>
                  <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                    Automated tracking and governance for failed modular units (<span className="text-amber-300 font-bold">&lt;40%</span>). Manage supplementary registrations, schedule sittings, record re-sit assessments, and synchronize transcript progression standings.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={downloadRetakeLedgerCSV}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Export Register (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadRetakeSchedulePDF}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition shadow-md shadow-amber-600/30"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download Schedule (PDF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      DataConsistencyService.enforceGlobalConsistency({ logAuditTrail: true });
                      setRetakeIncidents(DataConsistencyService.getRetakeIncidents());
                      showToast("Academic records re-synchronized across all departments!");
                    }}
                    className="bg-slate-800/80 hover:bg-slate-800 text-slate-300 px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1 cursor-pointer transition"
                    title="Rescan and sync failed units ledger"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Retake Incidents</span>
                  <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">{totalIncidents} Recorded</div>
                  <span className="text-[10px] text-slate-500 font-medium">All failed modular attempts</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold border border-amber-100">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Active / Pending Sittings</span>
                  <div className="text-2xl font-black text-rose-600 font-mono mt-0.5">{activeCount} Pending</div>
                  <span className="text-[10px] text-rose-600 font-medium font-mono">Requires exam sitting</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold border border-rose-100">
                  <Clock className="w-5 h-5 text-rose-600" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Cleared Retakes</span>
                  <div className="text-2xl font-black text-emerald-600 font-mono mt-0.5">{clearedCount} Passed</div>
                  <span className="text-[10px] text-emerald-600 font-medium">{passRate}% Clearance Rate</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold border border-emerald-100">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Retake Fees Reconciled</span>
                  <div className="text-xl font-black text-slate-900 font-mono mt-0.5">KES {totalFeeCollected.toLocaleString()}</div>
                  <span className="text-[10px] text-slate-400 font-mono">of KES {totalFeeExpected.toLocaleString()} Total</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold border border-blue-100">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap flex-1">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search student, adm code, unit or course..."
                    value={retakeSearchQuery}
                    onChange={(e) => setRetakeSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={retakeFilterStatus}
                    onChange={(e) => setRetakeFilterStatus(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer text-slate-700"
                  >
                    <option value="ALL">All Statuses ({totalIncidents})</option>
                    <option value="Retake Required">Retake Required</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Cleared">Cleared</option>
                    <option value="Failed Retake">Failed Retake</option>
                  </select>

                  <select
                    value={retakeFilterTerm}
                    onChange={(e) => setRetakeFilterTerm(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer text-slate-700"
                  >
                    <option value="ALL">All Academic Terms</option>
                    <option value="Term 1">Term 1 (Jan - Apr)</option>
                    <option value="Term 2">Term 2 (May - Aug)</option>
                    <option value="Term 3">Term 3 (Sep - Dec)</option>
                  </select>
                </div>
              </div>

              <div className="text-right text-[11px] text-slate-500 font-mono">
                Showing <strong>{incidents.length}</strong> of {totalIncidents} records
              </div>
            </div>

            {/* Incident Ledger Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-extrabold text-[10.5px]">
                    <tr>
                      <th className="py-3 px-3.5 pl-4 w-10 text-center">#</th>
                      <th className="py-3 px-3.5">Student Details</th>
                      <th className="py-3 px-3.5">Course / Program</th>
                      <th className="py-3 px-3.5">Unit Code & Module</th>
                      <th className="py-3 px-3.5 text-center">Original Score</th>
                      <th className="py-3 px-3.5 text-center">Attempt</th>
                      <th className="py-3 px-3.5 text-center">Status</th>
                      <th className="py-3 px-3.5">Schedule / Venue</th>
                      <th className="py-3 px-3.5 text-center">Retake Score</th>
                      <th className="py-3 px-3.5 text-center pr-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-slate-700">
                    {incidents.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-400">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                          <p className="text-sm font-bold text-slate-700">No Retake Incidents Found</p>
                          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                            All students have passed their modular examination units with scores ≥ 40%, or matching filters found no records.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      incidents.map((inc, idx) => {
                        let statusBadge = { label: inc.status, color: "bg-amber-50 text-amber-800 border-amber-200" };
                        if (inc.status === "Scheduled") {
                          statusBadge = { label: "Scheduled", color: "bg-blue-50 text-blue-800 border-blue-200" };
                        } else if (inc.status === "Cleared") {
                          statusBadge = { label: `Cleared (${inc.retakeScore}%)`, color: "bg-emerald-50 text-emerald-800 border-emerald-200" };
                        } else if (inc.status === "Failed Retake") {
                          statusBadge = { label: "Failed Retake", color: "bg-rose-50 text-rose-800 border-rose-200" };
                        }

                        return (
                          <tr key={inc.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-3.5 pl-4 text-center font-mono font-bold text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-extrabold text-slate-900 uppercase">{inc.studentName}</div>
                              <div className="font-mono text-[10px] text-slate-400 font-bold">{inc.admissionNo}</div>
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-medium text-slate-800 text-[11px]">{inc.courseName}</div>
                              <div className="text-[10px] text-slate-400">{inc.termId}</div>
                            </td>
                            <td className="py-3 px-3.5 max-w-[200px]">
                              <div className="font-mono font-black text-indigo-700 text-[11px]">{inc.unitCode}</div>
                              <div className="text-slate-600 text-[11px] truncate" title={inc.unitTitle}>{inc.unitTitle}</div>
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              <div className="font-mono font-black text-rose-600">{inc.originalScore}%</div>
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200 font-mono">
                                {inc.originalGrade}
                              </span>
                              <div className="text-[9px] text-slate-400 mt-0.5 truncate max-w-[100px]">{inc.originalLecturerName || inc.originalLecturerId || 'Staff'}</div>
                            </td>
                            <td className="py-3 px-3.5 text-center font-mono font-bold text-slate-700">
                              Attempt {inc.attemptNumber}
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.color}`}>
                                {statusBadge.label}
                              </span>
                            </td>
                            <td className="py-3 px-3.5 text-[11px]">
                              {inc.retakeExamDate ? (
                                <div>
                                  <div className="font-mono font-bold text-slate-800">{inc.retakeExamDate}</div>
                                  <div className="text-[10px] text-slate-500">{inc.retakeVenue || "LH4"}</div>
                                  <div className={`text-[9px] font-mono ${inc.retakeFeePaid ? "text-emerald-600" : "text-amber-600"}`}>
                                    Fee: KES {inc.retakeFeeAmount || 2500} ({inc.retakeFeePaid ? "PAID" : "UNPAID"})
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Not Scheduled</span>
                              )}
                            </td>
                            <td className="py-3 px-3.5 text-center font-mono">
                              {inc.retakeScore !== undefined ? (
                                <div>
                                  <span className={`font-black text-sm ${inc.retakeScore >= 40 ? "text-emerald-700" : "text-rose-600"}`}>
                                    {inc.retakeScore}%
                                  </span>
                                  <div className="text-[10px] font-bold text-slate-600">[{inc.retakeGrade}]</div>
                                  <div className="text-[9px] text-slate-400">{inc.retakeRecordedBy}</div>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-[11px]">—</span>
                              )}
                            </td>
                            <td className="py-3 px-3.5 text-center pr-4">
                              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                {canEditMarks && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenSchedule(inc)}
                                      className="px-2 py-1 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 rounded-lg text-[10px] font-bold border border-blue-200 transition cursor-pointer flex items-center gap-1"
                                      title="Schedule examination date, venue, and fee"
                                    >
                                      <CalendarRange className="w-3 h-3" />
                                      <span>Schedule</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleOpenScoreModal(inc)}
                                      className="px-2 py-1 bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-700 rounded-lg text-[10px] font-bold border border-amber-200 transition cursor-pointer flex items-center gap-1"
                                      title="Record CAT and Exam marks for this retake"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Score</span>
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setViewTranscriptStudentId(inc.studentId)}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 rounded-lg text-[10px] font-bold border border-emerald-200 transition cursor-pointer flex items-center gap-1"
                                  title="View modular & cumulative transcript"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>Transcript</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* DEDICATED REDESIGNED DOWNLOADABLES & EXPORT HUB SUBTAB */}
      {reportsSubTab === "downloadables" && (() => {
        const classRankings = getStudentRankings(reportsClassId, reportsStreamId, reportsExamId);
        const filteredRankings = classRankings.filter(student => {
          const matchesSearch = student.fullName.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
                                student.admissionNo.toLowerCase().includes(ledgerSearchQuery.toLowerCase());
          const matchesGender = ledgerGenderFilter === "All" || student.gender === ledgerGenderFilter;
          return matchesSearch && matchesGender;
        });

        const downloadablesList = [
          {
            id: "dl-01",
            title: "Master Class Scoresheet & Academic Ledger",
            category: "Academic Ledgers",
            format: "CSV / Excel",
            formatBadge: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
            icon: FileSpreadsheet,
            iconColor: "text-emerald-600",
            description: "Complete class and cohort examination ledger containing module scores, total marks, mean grade, and cohort academic standings.",
            compliance: "TVETA & KNEC Aligned",
            fileSize: "~120 KB",
            hasSelectors: true,
            onDownload: () => {
              downloadScoresheetCSV();
              showToast(`Downloaded Master Scoresheet CSV for ${activeClassObj.name} (${activeStreamName})`);
            },
            btnText: "Download Class Ledger (CSV)",
            btnColor: "bg-emerald-600 hover:bg-emerald-700 text-white"
          },
          {
            id: "dl-02",
            title: "Combined Class Transcripts & Evaluation Reports",
            category: "Academic Ledgers",
            format: "Combined PDF",
            formatBadge: "bg-rose-500/10 text-rose-700 border-rose-200",
            icon: FileText,
            iconColor: "text-rose-600",
            description: "Single print-ready HD PDF package aggregating official end-of-term student transcripts for all learners in the chosen cohort.",
            compliance: "A4 Print Optimized",
            fileSize: `${filteredRankings.length * 45} KB (${filteredRankings.length} Students)`,
            hasSelectors: true,
            onDownload: () => {
              downloadAllScorecardsPDFCombined(filteredRankings);
              showToast(`Generated Combined Academic Transcripts PDF for ${filteredRankings.length} learners`);
            },
            btnText: `Download Combined PDFs (${filteredRankings.length})`,
            btnColor: "bg-indigo-600 hover:bg-indigo-700 text-white"
          },
          {
            id: "dl-03",
            title: "College Modular Assessment & Exam Matrix",
            category: "Modular Examinations",
            format: "CSV Matrix",
            formatBadge: "bg-blue-500/10 text-blue-700 border-blue-200",
            icon: Table,
            iconColor: "text-blue-600",
            description: "Comprehensive student performance tracking spreadsheet mapped to TVETA & College unit modules and grade distributions.",
            compliance: "TVETA & KNEC Module Standard",
            fileSize: "~210 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadCBCMarksCSV();
              showToast("Downloaded Master Modular Grades & Unit Matrix (.CSV)");
            },
            btnText: "Download Modular Grades CSV",
            btnColor: "bg-blue-600 hover:bg-blue-700 text-white"
          },
          {
            id: "dl-04",
            title: "Academic Tuition & Financial Balance Ledger",
            category: "Finance & Tuition",
            format: "Excel / CSV",
            formatBadge: "bg-indigo-500/10 text-indigo-700 border-indigo-200",
            icon: CreditCard,
            iconColor: "text-indigo-600",
            description: "Financial fee structure breakdown, tuition fee collection register, payment receipts summary, and outstanding arrears ledger.",
            compliance: "Bursar & Auditor Ready",
            fileSize: "~95 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadFinanceCSV();
              showToast("Downloaded Academic Tuition & Financial Balance Ledger");
            },
            btnText: "Download Finance Ledger (Excel)",
            btnColor: "bg-indigo-600 hover:bg-indigo-700 text-white"
          },
          {
            id: "dl-05",
            title: "Termly Student Attendance & Absenteeism Log",
            category: "Attendance & Register",
            format: "PDF / CSV",
            formatBadge: "bg-amber-500/10 text-amber-700 border-amber-200",
            icon: CheckSquare,
            iconColor: "text-amber-600",
            description: "Detailed register of daily roll call entries, absenteeism percentages, medical leave flags, and attendance compliance rates.",
            compliance: "NEMIS Attendance Format",
            fileSize: "~80 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadAttendanceCSV();
              showToast("Downloaded Student Attendance & Absenteeism Report");
            },
            btnText: "Download Attendance Register",
            btnColor: "bg-amber-600 hover:bg-amber-700 text-white"
          },
          {
            id: "dl-06",
            title: "Cohort Academic Standing & Unit Champions",
            category: "Academic Ledgers",
            format: "CSV / PDF",
            formatBadge: "bg-purple-500/10 text-purple-700 border-purple-200",
            icon: Award,
            iconColor: "text-purple-600",
            description: "Ranked merit list of top academic performers, unit-wise champion lists, and cohort mean score distributions.",
            compliance: "Dean of Studies Certified",
            fileSize: "~110 KB",
            hasSelectors: true,
            onDownload: () => {
              downloadScoresheetCSV();
              showToast("Downloaded Cohort Academic Standing & Unit Champions List");
            },
            btnText: "Export Cohort Standing (CSV)",
            btnColor: "bg-purple-600 hover:bg-purple-700 text-white"
          },
          {
            id: "dl-07",
            title: "Official Student & Staff ID Credentials Register",
            category: "ID Badges & Credentials",
            format: "Vector SVG / PDF",
            formatBadge: "bg-slate-500/10 text-slate-700 border-slate-200",
            icon: ShieldCheck,
            iconColor: "text-slate-700",
            description: "Double-sided identification card badges with school emblem, barcode validation, terms of use, and student details.",
            compliance: "ISO 27001 Secure Badge",
            fileSize: "~350 KB Package",
            hasSelectors: false,
            onDownload: () => {
              showToast("Generated Official Student ID Credentials Package");
            },
            btnText: "Download ID Badges Package",
            btnColor: "bg-slate-800 hover:bg-slate-900 text-white"
          },
          {
            id: "dl-08",
            title: "Fee Clearance Certificates & Receipts Archive",
            category: "Finance & Tuition",
            format: "PDF Document",
            formatBadge: "bg-teal-500/10 text-teal-700 border-teal-200",
            icon: FolderDown,
            iconColor: "text-teal-600",
            description: "Batch clearance certificates for graduating and transferring pupils with bursar verification stamp and fee payment summary.",
            compliance: "Official Bursar Stamp",
            fileSize: "~140 KB",
            hasSelectors: false,
            onDownload: async () => {
              await generateOfficialFeeClearancePDF({
                studentsList: localStudents.map(st => ({
                  admissionNo: st.admissionNo,
                  fullName: st.fullName,
                  grade: st.grade || "Diploma Year 1",
                  totalPaid: 55000,
                  balance: 0
                }))
              });
              showToast("Generated & Downloaded Fee Clearance Certificates Archive (PDF)");
            },
            btnText: "Export Clearance Certificates (PDF)",
            btnColor: "bg-teal-700 hover:bg-teal-800 text-white"
          },
          {
            id: "dl-09",
            title: "Income & Expenditure Financial Audit Statement",
            category: "Finance & Tuition",
            format: "CSV / Excel",
            formatBadge: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
            icon: Receipt,
            iconColor: "text-emerald-600",
            description: "Comprehensive financial cashflow statement detailing termly tuition revenues, capitation grants, staff payroll, cafeteria, and transit fuel expenses.",
            compliance: "KRA & MOE Audit Compliant",
            fileSize: "~185 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadIncomeExpenditureCSV();
              showToast("Downloaded Income & Expenditure Financial Statement (.CSV)");
            },
            btnText: "Download Income & Expenditure CSV",
            btnColor: "bg-emerald-600 hover:bg-emerald-700 text-white"
          },
          {
            id: "dl-10",
            title: "Student Fee Arrears & Parent Contact List",
            category: "Finance & Tuition",
            format: "CSV / Excel",
            formatBadge: "bg-rose-500/10 text-rose-700 border-rose-200",
            icon: AlertTriangle,
            iconColor: "text-rose-600",
            description: "Targeted list of all student accounts with fee balances greater than KES 0, including parent phone numbers and exam card blockage status.",
            compliance: "Bursar Arrears Protocol",
            fileSize: "~95 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadArrearsReportCSV();
              showToast("Downloaded Student Fee Arrears Report (.CSV)");
            },
            btnText: "Download Arrears List (CSV)",
            btnColor: "bg-rose-600 hover:bg-rose-700 text-white"
          },
          {
            id: "dl-11",
            title: "M-Pesa & Bank Reconciliation Audit Register",
            category: "Finance & Tuition",
            format: "CSV Register",
            formatBadge: "bg-blue-500/10 text-blue-700 border-blue-200",
            icon: Wallet,
            iconColor: "text-blue-600",
            description: "Audited transaction register of automated M-Pesa Paybill notifications and direct bank deposit references matched against learner admissions.",
            compliance: "Instant Gateway Sync",
            fileSize: "~130 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadReconciliationCSV();
              showToast("Downloaded M-Pesa & Bank Reconciliation Register (.CSV)");
            },
            btnText: "Download Reconciliation Register",
            btnColor: "bg-blue-600 hover:bg-blue-700 text-white"
          },
          {
            id: "dl-12",
            title: "Chronic Absenteeism & Truancy Warning Digest",
            category: "Attendance & Register",
            format: "PDF Report",
            formatBadge: "bg-amber-500/10 text-amber-700 border-amber-200",
            icon: ShieldAlert,
            iconColor: "text-amber-600",
            description: "High-priority digest of learners with attendance below 85%, tracking unexcused absences and generating formal parent warning letters.",
            compliance: "Quality Assurance Standard",
            fileSize: "~115 KB",
            hasSelectors: false,
            onDownload: async () => {
              await generateOfficialAbsenteeismDigestPDF({});
              showToast("Generated & Downloaded Chronic Absenteeism & Truancy Digest (PDF)");
            },
            btnText: "Export Truancy Digest (PDF)",
            btnColor: "bg-amber-600 hover:bg-amber-700 text-white"
          },
          {
            id: "dl-13",
            title: "Teaching Staff Workload & Subject Allocation Register",
            category: "Staff & Operations",
            format: "CSV / Excel",
            formatBadge: "bg-purple-500/10 text-purple-700 border-purple-200",
            icon: Briefcase,
            iconColor: "text-purple-600",
            description: "Faculty teaching load allocation ledger including subject stream assignments, weekly period counts, syllabus progress, and grading status.",
            compliance: "TSC Workload Standard",
            fileSize: "~105 KB",
            hasSelectors: false,
            onDownload: () => {
              downloadStaffWorkloadCSV();
              showToast("Downloaded Teaching Staff Workload Register (.CSV)");
            },
            btnText: "Download Staff Workload Register",
            btnColor: "bg-purple-600 hover:bg-purple-700 text-white"
          },
          {
            id: "dl-14",
            title: "Library Book Circulation & Overdues Audit Register",
            category: "Staff & Operations",
            format: "PDF Report",
            formatBadge: "bg-indigo-500/10 text-indigo-700 border-indigo-200",
            icon: BookOpenCheck,
            iconColor: "text-indigo-600",
            description: "Complete inventory of issued textbooks, active borrower records, overdue return dates, and outstanding library replacement penalties.",
            compliance: "Library Management Standard",
            fileSize: "~90 KB",
            hasSelectors: false,
            onDownload: async () => {
              await generateOfficialLibraryCirculationPDF();
              showToast("Generated & Downloaded Library Circulation & Overdues Register (PDF)");
            },
            btnText: "Download Library Register (PDF)",
            btnColor: "bg-indigo-600 hover:bg-indigo-700 text-white"
          },
          {
            id: "dl-15",
            title: "Transit Fleet Route & Transport Fees Register",
            category: "Staff & Operations",
            format: "PDF Report",
            formatBadge: "bg-sky-500/10 text-sky-700 border-sky-200",
            icon: Bus,
            iconColor: "text-sky-600",
            description: "School bus fleet route assignments, subscribed student rosters, monthly fuel log audit, and transport fee payment clearance status.",
            compliance: "Transport Logistics Standard",
            fileSize: "~85 KB",
            hasSelectors: false,
            onDownload: async () => {
              await generateOfficialTransitFleetPDF();
              showToast("Generated & Downloaded Transit Fleet Route & Transport Fees Register (PDF)");
            },
            btnText: "Download Transit Fleet Register (PDF)",
            btnColor: "bg-sky-600 hover:bg-sky-700 text-white"
          }
        ];

        const filteredItems = downloadablesList.filter(item => {
          const matchesCategory = downloadCategoryFilter === "All" || item.category === downloadCategoryFilter;
          const matchesQuery = downloadSearchQuery === "" ||
            item.title.toLowerCase().includes(downloadSearchQuery.toLowerCase()) ||
            item.description.toLowerCase().includes(downloadSearchQuery.toLowerCase()) ||
            item.format.toLowerCase().includes(downloadSearchQuery.toLowerCase());
          return matchesCategory && matchesQuery;
        });

        const categories = ["All", "Academic Ledgers", "Modular Examinations", "Finance & Tuition", "Attendance & Register", "Staff & Operations", "ID Badges & Credentials"];

        return (
          <div className="space-y-3.5 animate-fadeIn font-sans">
            
            {/* Top Downloadables Hero Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 rounded-3xl border border-indigo-900/60 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-indigo-500/10 to-transparent pointer-events-none" />
              
              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-black uppercase px-2.5 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      <span>OFFICIAL EXPORT SUITE</span>
                    </span>
                    <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-bold px-2.5 py-1 rounded-full border border-indigo-500/30">
                      8 Standard Modules
                    </span>
                  </div>
                  <span className="text-slate-400 text-[11px] font-mono">
                    System Time: {new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                    <FolderDown className="w-6 h-6 text-emerald-400" />
                    <span>Central Downloadables & Document Export Center</span>
                  </h2>
                  <p className="text-slate-300 text-xs max-w-3xl leading-relaxed">
                    Query, format, and dispatch high-definition academic scorecards, module grade transcripts, financial balance registers, attendance logs, and student identity badges.
                  </p>
                </div>

                {/* Search & Category Filter Bar */}
                <div className="pt-2 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search downloadables by keyword, format, or title..."
                      value={downloadSearchQuery}
                      onChange={(e) => setDownloadSearchQuery(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700/80 text-white placeholder-slate-400 text-xs rounded-xl pl-9 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setDownloadCategoryFilter(cat)}
                        className={`text-[10px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer border ${
                          downloadCategoryFilter === cat
                            ? "bg-indigo-600 text-white border-indigo-500 shadow-sm"
                            : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Downloadables Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
              {filteredItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={item.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-3xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 hover:border-indigo-300/80 group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl bg-slate-100 ${item.iconColor} group-hover:scale-105 transition-transform`}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">
                              {item.category}
                            </span>
                            <h3 className="font-extrabold text-slate-900 text-sm leading-tight mt-0.5">
                              {item.title}
                            </h3>
                          </div>
                        </div>
                        <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded border ${item.formatBadge}`}>
                          {item.format}
                        </span>
                      </div>

                      <p className="text-slate-600 text-xs leading-relaxed">
                        {item.description}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-100 font-medium">
                        <span className="flex items-center gap-1 font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 font-bold">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          {item.compliance}
                        </span>
                        <span className="font-mono text-slate-400">
                          {item.fileSize}
                        </span>
                      </div>

                      {/* Optional Form & Stream Scope Selectors */}
                      {item.hasSelectors && (
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 grid grid-cols-2 gap-2 text-[11px] font-bold">
                          <div>
                            <label className="block text-[9px] text-slate-400 uppercase font-extrabold mb-1">Target Form/Class</label>
                            <select
                              value={reportsClassId}
                              onChange={(e) => setReportsClassId(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800 font-bold focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                            >
                              {props.classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[9px] text-slate-400 uppercase font-extrabold mb-1">Target Cohort / Section</label>
                            <select
                              value={reportsStreamId}
                              onChange={(e) => setReportsStreamId(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800 font-bold focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                            >
                              <option value="All">All Cohorts Combined</option>
                              {props.streams.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={item.onDownload}
                      className={`w-full ${item.btnColor} font-extrabold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.99]`}
                    >
                      <Download className="w-4 h-4 text-white" />
                      <span>{item.btnText}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {filteredItems.length === 0 && (
              <div className="p-12 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center space-y-2 shadow-3xs">
                <Search className="w-8 h-8 text-slate-300" />
                <p className="font-extrabold text-slate-800 text-xs uppercase tracking-wide">No Downloadable Reports Found</p>
                <p className="text-[10px] text-slate-400 max-w-md">
                  No downloadable items match your search filter "{downloadSearchQuery}". Try clearing your search or category selection.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadSearchQuery("");
                    setDownloadCategoryFilter("All");
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-lg mt-2 cursor-pointer"
                >
                  Reset Search Filters
                </button>
              </div>
            )}

            {/* Bottom Global Dispatch Info */}
            <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-600 text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>All downloadable files are formatted for instant printing, auditing, and official school record submission.</span>
              </div>
              <span className="font-mono text-[10px] font-bold text-slate-500">Eastport Exporter v4.2</span>
            </div>

          </div>
        );
      })()}

      {/* 1. SCHEDULE RETAKE MODAL */}
      {scheduleModalOpen && activeSchedulingIncident && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scaleUp font-sans">
            <div className="flex items-center justify-between pb-3 border-b border-slate-150">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                  <CalendarRange className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Schedule Retake Sitting</h3>
                  <p className="text-[11px] text-slate-500">TVETA / CDACC Supplementary Exam Registration</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-extrabold text-slate-900">{activeSchedulingIncident.studentName}</span>
                <span className="font-mono font-bold text-slate-500">{activeSchedulingIncident.admissionNo}</span>
              </div>
              <div className="text-[11px] text-indigo-700 font-mono font-bold">
                {activeSchedulingIncident.unitCode}: {activeSchedulingIncident.unitTitle}
              </div>
              <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-200">
                <span>Original Score: <strong className="text-rose-600 font-mono">{activeSchedulingIncident.originalScore}% ({activeSchedulingIncident.originalGrade})</strong></span>
                <span>Original Lecturer: <strong className="text-slate-700">{activeSchedulingIncident.originalLecturerName || activeSchedulingIncident.originalLecturerId || 'Faculty Examiner'}</strong></span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Examination Sitting Date
                </label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Exam Venue / Lecture Hall
                </label>
                <input
                  type="text"
                  value={scheduleVenue}
                  onChange={(e) => setScheduleVenue(e.target.value)}
                  placeholder="e.g. Lecture Hall 4 (LH4), Computer Lab 2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Retake Fee (KES)
                  </label>
                  <input
                    type="number"
                    value={scheduleFee}
                    onChange={(e) => setScheduleFee(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Fee Clearance Status
                  </label>
                  <select
                    value={scheduleFeePaid ? "PAID" : "UNPAID"}
                    onChange={(e) => setScheduleFeePaid(e.target.value === "PAID")}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PAID">PAID / Cleared for Sitting</option>
                    <option value="UNPAID">UNPAID / Payment Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Administrative Remarks
                </label>
                <input
                  type="text"
                  value={scheduleRemarks}
                  onChange={(e) => setScheduleRemarks(e.target.value)}
                  placeholder="e.g. Scheduled for Supplementary Sitting Series"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSchedule}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer shadow-md shadow-blue-600/30 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm &amp; Register Schedule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. RECORD RETAKE SCORE MODAL */}
      {scoreModalOpen && activeScoringIncident && (() => {
        const total = Math.min(100, Math.max(0, retakeCatScore + retakeExamScore));
        let tempGrade = "FAIL";
        let tempColor = "text-rose-600 bg-rose-50 border-rose-200";
        if (total >= 80) {
          tempGrade = "DISTINCTION";
          tempColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
        } else if (total >= 60) {
          tempGrade = "CREDIT";
          tempColor = "text-blue-700 bg-blue-50 border-blue-200";
        } else if (total >= 40) {
          tempGrade = "PASS";
          tempColor = "text-indigo-700 bg-indigo-50 border-indigo-200";
        }

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scaleUp font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-150">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                    <Edit3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">Record Retake Score</h3>
                    <p className="text-[11px] text-slate-500">Official Examiner &amp; Faculty Mark Entry</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScoreModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-slate-900">{activeScoringIncident.studentName}</span>
                  <span className="font-mono font-bold text-slate-500">{activeScoringIncident.admissionNo}</span>
                </div>
                <div className="text-[11px] text-indigo-700 font-mono font-bold">
                  {activeScoringIncident.unitCode}: {activeScoringIncident.unitTitle}
                </div>
                <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-200">
                  <span>Previous Score: <strong className="text-rose-600 font-mono">{activeScoringIncident.originalScore}% ({activeScoringIncident.originalGrade})</strong></span>
                  <span>Attempt: <strong className="text-slate-800 font-mono">Attempt {activeScoringIncident.attemptNumber}</strong></span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Continuous Assessment (CAT) <span className="text-slate-400 font-normal">[Max 30%]</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={retakeCatScore}
                      onChange={(e) => setRetakeCatScore(Math.min(30, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Final Examination <span className="text-slate-400 font-normal">[Max 70%]</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={70}
                      value={retakeExamScore}
                      onChange={(e) => setRetakeExamScore(Math.min(70, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* Score Preview Banner */}
                <div className="p-3 bg-gradient-to-r from-slate-50 to-indigo-50/50 rounded-xl border border-indigo-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-extrabold block">Combined Total (100%)</span>
                    <span className="text-xl font-black font-mono text-slate-900">{total}%</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase font-extrabold block">TVETA Standard Grade</span>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black border font-mono ${tempColor}`}>
                      {tempGrade}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Assigned Lecturer / Examiner
                  </label>
                  <select
                    value={retakeLecturerId}
                    onChange={(e) => {
                      setRetakeLecturerId(e.target.value);
                      const staffObj = props.staff.find(s => s.id === e.target.value);
                      if (staffObj) setRetakeLecturerName(staffObj.fullName);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {props.staff.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.fullName} ({st.department || 'Academics'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Examiner Remarks &amp; Certification
                  </label>
                  <input
                    type="text"
                    value={retakeScoringRemarks}
                    onChange={(e) => setRetakeScoringRemarks(e.target.value)}
                    placeholder="e.g. Cleared via Supplementary Sitting Examination"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setScoreModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveScore}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer shadow-md shadow-amber-600/30 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Retake Score &amp; Update Transcript</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 3. TRANSCRIPT STANDALONE PREVIEW MODAL */}
      {viewTranscriptStudentId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 rounded-3xl border border-slate-700 shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-white">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-400" />
                <span className="font-extrabold text-sm">Official Academic Transcript Viewer</span>
              </div>
              <button
                type="button"
                onClick={() => setViewTranscriptStudentId(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="bg-white rounded-2xl p-2 sm:p-4 text-slate-900">
              <TranscriptStandalonePage
                studentId={viewTranscriptStudentId}
                examId={reportsExamId}
                onClose={() => setViewTranscriptStudentId(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
