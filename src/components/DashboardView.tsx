/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import StudentSearchSelector from "./StudentSearchSelector";
import { calculateGradeByCurriculum } from "./AcademicReportsSuite";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { formatDate } from "../lib/dateUtils";
import { jsPDF } from "jspdf";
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
  SchoolClass,
  ClassStream,
  Subject,
  TeacherSubjectAllocation,
  formatTeacherName,
  UserRole,
  PrincipalTodo,
  SystemAuditLog
} from "../types";
import { DongleScholarDatabase } from "../db";
import { drawSchoolLogoInPdf, SchoolLogo, addDongleFooterToPdf, getSchoolBrandOptions } from "../lib/logoPresets";

interface DashboardViewProps {
  students: Student[];
  staff: Staff[];
  bills: StudentFeeBill[];
  feeReceipts?: FeeReceipt[];
  attendance: StudentClassAttendance[];
  announcements: Announcement[];
  substitutes: SubstituteLesson[];
  onNavigate: (tab: string) => void;
  onUpdateFeeBills?: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts?: (receipts: FeeReceipt[]) => void;
  role: string;
}

function SubjectCircularProgress({ percent, letter, title, avg, strokeColor }: {
  percent: number;
  letter: string;
  title: string;
  avg: string;
  strokeColor: string;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="flex flex-col items-center p-3 text-center transition-all hover:scale-105 duration-200 bg-slate-50/50 border border-slate-100/60 rounded-2xl">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-16 h-16 transform -rotate-90">
          <circle
            cx="32"
            cy="32"
            r={radius}
            className="stroke-slate-100 fill-none"
            strokeWidth="4"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-[11px] font-extrabold text-slate-800 leading-none">{percent}%</span>
          <span className="text-[8px] text-slate-400 font-bold uppercase mt-0.5 leading-none">{letter}</span>
        </div>
      </div>
      <h5 className="text-[11px] font-bold text-slate-800 mt-2 truncate w-full">{title}</h5>
      <span className="text-[9px] text-slate-400 font-medium block mt-0.5">{avg}</span>
    </div>
  );
}

export default function DashboardView({
  students,
  staff,
  bills,
  feeReceipts = [],
  attendance,
  announcements,
  substitutes,
  onNavigate,
  onUpdateFeeBills = () => {},
  onUpdateFeeReceipts = () => {},
  role
}: DashboardViewProps) {
  const profile = DongleScholarDatabase.get<any>("profile") || { name: "Dongle Analytics Scholar" };
  // Query additional collections safely from central database
  const parents = DongleScholarDatabase.get<Parent[]>("parents") || [];
  const books = DongleScholarDatabase.get<Book[]>("books") || [];
  const bookIssues = DongleScholarDatabase.get<BookIssue[]>("book_issues") || [];
  const routes = DongleScholarDatabase.get<TransportRoute[]>("routes") || [];
  const studentTransport = DongleScholarDatabase.get<StudentTransportAssignment[]>("student_transport") || [];
  const dorms = DongleScholarDatabase.get<Dormitory[]>("dorms") || [];
  const beds = DongleScholarDatabase.get<DormBed[]>("beds") || [];
  const discipline = DongleScholarDatabase.get<DisciplineIncident[]>("discipline") || [];
  const clinic = DongleScholarDatabase.get<ClinicVisit[]>("clinic") || [];
  const meals = DongleScholarDatabase.get<MealPlan[]>("meals") || [];
  const mealSubs = DongleScholarDatabase.get<StudentMealSubscription[]>("meal_subs") || [];
  const examMarks = DongleScholarDatabase.get<ExamMark[]>("exam_marks") || [];
  const exams = DongleScholarDatabase.get<Exam[]>("exams") || [];
  const teacherSubjects = DongleScholarDatabase.get<any[]>("teacher_subjects") || [];
  const classes = DongleScholarDatabase.get<SchoolClass[]>("classes") || [];
  const streams = DongleScholarDatabase.get<ClassStream[]>("streams") || [];
  const subjects = DongleScholarDatabase.get<Subject[]>("subjects") || [];
  const vehicles = DongleScholarDatabase.get<TransportVehicle[]>("vehicles") || [];
  const auditLogs = DongleScholarDatabase.get<SystemAuditLog[]>("audit_logs") || [];

  // Local simulated active profile selectors
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("ST-01"); // Mwalimu Mwangi
  const [selectedParentId, setSelectedParentId] = useState<string>("P-01"); // John Kamau Kuria
  const [selectedStudentId, setSelectedStudentId] = useState<string>("S-01"); // Kelvin Kuria Kamau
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

  // Principal Interactive To-Do list states & CRUD handlers
  const [todos, setTodos] = useState<PrincipalTodo[]>(() => {
    return DongleScholarDatabase.get<PrincipalTodo[]>("principal_todos") || [];
  });
  const [newTodoTask, setNewTodoTask] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState<"High" | "Medium" | "Low">("High");
  const [newTodoCategory, setNewTodoCategory] = useState<"Academic" | "Finance" | "Staffing" | "Facility" | "Other">("Academic");
  const [newTodoDueDate, setNewTodoDueDate] = useState("2026-06-15");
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
      dueDate: newTodoDueDate || "2026-06-15",
      completed: false,
      createdAt: "2026-06-12"
    };

    const updated = [...todos, newTodo];
    setTodos(updated);
    DongleScholarDatabase.save("principal_todos", updated);
    DongleScholarDatabase.logAction("To-Do Created", "Principal Admin", `Created administrative action task: "${newTodo.task}"`, "Administration");
    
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
        DongleScholarDatabase.logAction(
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
    DongleScholarDatabase.save("principal_todos", updated);
  };

  const handleDeleteTodo = (id: string) => {
    const taskToDelete = todos.find(t => t.id === id);
    if (!taskToDelete) return;

    const updated = todos.filter(t => t.id !== id);
    setTodos(updated);
    DongleScholarDatabase.save("principal_todos", updated);
    DongleScholarDatabase.logAction("To-Do Deleted", "Principal Admin", `Removed task: "${taskToDelete.task}"`, "Administration");
  };

  const handleStartEdit = (id: string, currentTask: string) => {
    setEditingTodoId(id);
    setEditingTodoTask(currentTask);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingTodoTask.trim()) return;
    const updated = todos.map(t => {
      if (t.id === id) {
        DongleScholarDatabase.logAction("To-Do Updated", "Principal Admin", `Updated task from "${t.task}" to "${editingTodoTask.trim()}"`, "Administration");
        return { ...t, task: editingTodoTask.trim() };
      }
      return t;
    });
    setTodos(updated);
    DongleScholarDatabase.save("principal_todos", updated);
    setEditingTodoId(null);
    setEditingTodoTask("");
  };

  const handleCancelEdit = () => {
    setEditingTodoId(null);
    setEditingTodoTask("");
  };

  // Format Helper for Kenyan Letter Grades (8-4-4 and standard school grading)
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
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const studentClass = classes.find(c => c.id === student.classId)?.name || student.classId;
    const studentStream = streams.find(st => st.id === student.streamId)?.name || "Not Set";
    const studentParent = parents.find(p => p.id === student.guardianId);

    const studentRankings = getStudentRankings(student.classId, "All", examId);
    const studentRankInfo = studentRankings.find(r => r.studentId === studentId);
    if (!studentRankInfo) return;

    const totalSubjects = subjects.length;
    const maxPossibleMarks = totalSubjects * 100;

    let dynamicRemarks = "The student is highly recommended for cooperative peer study. Continual practice will yield exceptional scores.";
    if (studentRankInfo.meanScore >= 80) {
      dynamicRemarks = "An exemplary and highly focused student who consistently achieves stellar results. Outstanding academic leadership!";
    } else if (studentRankInfo.meanScore >= 65) {
      dynamicRemarks = "A reliable, disciplined and diligent learner. Demonstrates immense potential with continuous self-driven revisions.";
    } else if (studentRankInfo.meanScore >= 50) {
      dynamicRemarks = "Satisfactory performance. The student has the potential to excel if they dedicate more time to science and languages.";
    } else if (studentRankInfo.meanScore < 50) {
      dynamicRemarks = "Below potential. Close monitoring, extra tutor guidance, and consistent homework revisions are highly recommended.";
    }

    const doc = new jsPDF({
      orientation: "p",
      unit: "mm",
      format: "a4"
    });

    const brand = getSchoolBrandOptions(profile);
    const hexToRgb = (hex: string) => {
      const clean = (hex || "#0f172a").replace("#", "");
      return [
        parseInt(clean.substring(0, 2), 16) || 15,
        parseInt(clean.substring(2, 4), 16) || 23,
        parseInt(clean.substring(4, 6), 16) || 42
      ];
    };
    const [pR, pG, pB] = hexToRgb(brand.primaryBrandColor);
    const [sR, sG, sB] = hexToRgb(brand.secondaryBrandColor);

    // Draw official looking border
    doc.setDrawColor(pR, pG, pB);
    doc.setLineWidth(1.5);
    doc.rect(5, 5, 200, 287);

    doc.setDrawColor(226, 232, 240); // light gray inner
    doc.setLineWidth(0.5);
    doc.rect(7, 7, 196, 283);

    // Header title band
    doc.setFillColor(pR, pG, pB);
    doc.rect(7, 7, 196, 28, "F");

    // Draw beautiful vector logo/crest inside the header
    drawSchoolLogoInPdf(doc, profile?.logoUrl, 19, 21, 13);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`${(profile.name || "School").toUpperCase()}`, 29, 15);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(251, 191, 36); // gold accent
    doc.text(profile.motto ? `"${profile.motto.toUpperCase()}"` : "REPUBLIC OF KENYA • STATE DEPARTMENT FOR EDUCATION", 29, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(203, 213, 225);
    doc.text(`${profile.address || "P.O. Box 72-20214"} • Tel: ${profile.phone || "+254 712 345 678"}`, 29, 25);
    doc.text(`Email: ${profile.email || "info@shule.sc.ke"} • Web: ${profile.website || "www.shule.sc.ke"}`, 29, 29);

    doc.setFillColor(sR, sG, sB); // secondary brand flag
    doc.rect(140, 7, 63, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("OFFICIAL ACADEMIC TRANSCRIPT", 141, 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(`Exam: ${exams.find((e) => e.id === examId)?.name || examId}`, 143, 22);
    doc.text(`Printed: ${new Date().toLocaleDateString("en-KE")}`, 143, 27);

    // Student Particulars
    doc.setFillColor(248, 250, 252); // slate-50
    doc.rect(10, 40, 190, 22, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(10, 40, 190, 22, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text("STUDENT NAME", 15, 46);
    doc.text("ADMISSION CODE", 65, 46);
    doc.text("FORM / CLASS COHORT", 110, 46);
    doc.text("PARENT / GUARDIAN", 155, 46);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(student.fullName.toUpperCase(), 15, 53);
    doc.text(student.admissionNo, 65, 53);
    doc.text(`${studentClass} - Stream ${studentStream}`, 110, 53);
    doc.text(studentParent?.fullName || "Not Linked", 155, 53);

    // Table Header
    let currentY = 70;
    doc.setFillColor(241, 245, 249); // slate-100
    doc.rect(10, currentY, 190, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85); // slate-700
    doc.text("Subject Name", 15, currentY + 5.5);
    doc.text("System", 65, currentY + 5.5);
    doc.text("Marks", 95, currentY + 5.5);
    doc.text("Grade", 120, currentY + 5.5);
    doc.text("Subject Teacher Remarks", 140, currentY + 5.5);

    currentY += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);

    // Loop subjects
    subjects.forEach((sub, index) => {
      const score = studentRankInfo.subjectScores[sub.id] || 0;
      const gradeInfo = calculateGradeByCurriculum(score, sub.curriculumType);
      const matchedMark = examMarks.find(
        m => m.studentId === studentId && m.examId === examId && m.subjectId === sub.id
      );
      const rmrk = matchedMark ? (matchedMark.remarks || "Satisfactory progress.") : `${gradeInfo.remarks} progress.`;

      // Row bg shading
      if (index % 2 === 0) {
        doc.setFillColor(255, 255, 255);
      } else {
        doc.setFillColor(248, 250, 252);
      }
      doc.rect(10, currentY, 190, 8.5, "F");

      doc.setFont("helvetica", "bold");
      doc.text(sub.name, 15, currentY + 5.5);
      doc.setFont("helvetica", "normal");
      doc.text(sub.curriculumType.toUpperCase(), 65, currentY + 5.5);
      doc.setFont("helvetica", "bold");
      doc.text(`${score}%`, 95, currentY + 5.5);
      doc.text(gradeInfo.grade, 120, currentY + 5.5);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(71, 85, 105);
      // Limit remarks to length to fit in PDF
      const displayRmrk = rmrk.length > 38 ? `${rmrk.substring(0, 35)}...` : rmrk;
      doc.text(`"${displayRmrk}"`, 140, currentY + 5.5);
      doc.setTextColor(15, 23, 42);

      // Row separator
      doc.setDrawColor(241, 245, 249);
      doc.line(10, currentY + 8.5, 200, currentY + 8.5);

      currentY += 8.5;
    });

    // Space for KPIs
    currentY += 5;
    doc.setFillColor(248, 250, 252);
    doc.rect(10, currentY, 92, 30, "F");
    doc.setDrawColor(226, 232, 240);
    doc.rect(10, currentY, 92, 30, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(79, 70, 229); // indigo
    doc.text("ACADEMIC SCORE AGGREGATION", 15, currentY + 6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.text(`Total Score Sum:`, 15, currentY + 12);
    doc.text(`Overall Mean Percentage:`, 15, currentY + 17);
    doc.text(`Report Mean Grade:`, 15, currentY + 22);
    doc.text(`Academic System:`, 15, currentY + 27);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`${studentRankInfo.totalScore} / ${maxPossibleMarks}`, 65, currentY + 12);
    doc.text(`${studentRankInfo.meanScore}%`, 65, currentY + 17);
    doc.setTextColor(79, 70, 229);
    doc.text(studentRankInfo.meanGrade, 65, currentY + 22);
    doc.setTextColor(15, 23, 42);
    doc.text("Kenyan National", 65, currentY + 27);

    // Rankings
    doc.setFillColor(248, 250, 252);
    doc.rect(108, currentY, 92, 30, "F");
    doc.rect(108, currentY, 92, 30, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9); // amber
    doc.text("CLASS COHORT PLACEMENT RANKINGS", 113, currentY + 6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.text(`Form / Class Rank:`, 113, currentY + 14);
    doc.text(`Stream Rank Position:`, 113, currentY + 22);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`Position #${studentRankInfo.classRank}`, 160, currentY + 14);
    doc.text(`Position #${studentRankInfo.streamRank}`, 160, currentY + 22);

    // Signatures block at bottom of page
    currentY += 35;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("CLASS TEACHER SIGNATURE", 15, currentY);
    doc.text("SCHOOL PRINCIPAL SEAL", 80, currentY);
    doc.text("GUARDIAN ACKNOWLEDGEMENT", 145, currentY);

    doc.setDrawColor(203, 213, 225);
    doc.line(15, currentY + 6, 65, currentY + 6);
    doc.line(80, currentY + 6, 130, currentY + 6);
    doc.line(145, currentY + 6, 195, currentY + 6);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text("Julius Kiprop", 15, currentY + 10);
    doc.text("M.K.BENJAMIN", 80, currentY + 10);
    doc.text("Signature / Seal Date", 145, currentY + 10);

    // Stamp & Signature Placeholder Box
    doc.setDrawColor(148, 163, 184); // slate-400
    doc.setLineWidth(0.5);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.rect(98, currentY - 10, 40, 18);
    doc.setLineDashPattern([], 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text("Stamp & Signature", 118, currentY - 1, { align: "center" });

    addDongleFooterToPdf(doc);

    doc.save(`Report_Card_${student.admissionNo}_${student.fullName.replace(/\s+/g, "_")}.pdf`);
  };

  // Role Grouping Helpers for granular Dongle School ERP permissions mapping
  const isAdministrativeRole = [
    "Super Admin",
    "School Admin",
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean"
  ].includes(role);

  const isPrincipal = [
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean"
  ].includes(role);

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

  const staffAttendance = DongleScholarDatabase.get<StaffAttendance[]>("staff_attendance") || [];
  const staffAttendanceToday = staffAttendance.filter(sa => sa.date === "2026-06-12");
  const staffOnDutyCount = staffAttendanceToday.length > 0
    ? staffAttendanceToday.filter(sa => sa.status === "Present" || sa.status === "Late").length
    : staff.filter(s => s.status === "Active").length;
  const totalActiveStaffCount = staff.filter(s => s.status === "Active").length || 15;

  const totalBilled = bills.reduce((acc, b) => acc + b.totalBilled - b.discount, 0);
  const totalPaid = bills.reduce((acc, b) => acc + b.paidAmount, 0);
  const pendingFees = bills.reduce((acc, b) => acc + b.balance, 0);

  const attendanceToday = attendance.filter(a => a.date === "2026-06-12");
  const presentsCount = attendanceToday.filter(a => a.status === "Present" || a.status === "Late").length;
  const absentsCount = attendanceToday.filter(a => a.status === "Absent").length;
  const attendancePercentage = attendanceToday.length
    ? Math.round((presentsCount / attendanceToday.length) * 100)
    : 95;

  const financeData = [
    { name: "Total Billed", amount: totalBilled },
    { name: "Collected Fees", amount: totalPaid },
    { name: "Outstanding", amount: pendingFees }
  ];

  const classEnrollmentData = [
    { name: "Diploma Eng", count: students.filter(s => s.classId === "C8").length },
    { name: "Diploma Bus", count: students.filter(s => s.classId === "G7").length },
    { name: "Cert ICT", count: students.filter(s => s.classId === "G6").length }
  ];

  const attendanceTrends = [
    { day: "Mon", attendance: 98 },
    { day: "Tue", attendance: 97 },
    { day: "Wed", attendance: 96 },
    { day: "Thu", attendance: 99 },
    { day: "Fri", attendance: attendancePercentage }
  ];

  const recentAdmissions = students.slice(-2).reverse();

  // ----------------------------------------------------
  // II. TEACHER DASHBOARD PRE-COMPUTATIONS
  // ----------------------------------------------------
  const currentTeacher = staff.find(t => t.id === selectedTeacherId) || staff.filter(s => s.type === "Teaching")[0];
  
  // Class teacher logic: Find classes where currentTeacher is classTeacherId, strictly allowed only if role is Class Teacher or Admin/Super/Academic/Principal
  const classesInCharge = (role === "Class Teacher" || role === "Super Admin" || role === "School Admin" || role === "Principal / Director" || role === "Deputy Principal" || role === "Academic Dean")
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
    <div className="space-y-6 font-sans">
      
      {/* 👑 SUPER ADMIN & ADMIN CORE DASHBOARD (SCHOLARLY STYLE) */}
      {isAdministrativeRole && (
        <div className="space-y-6 animate-fadeIn pb-12">

          {/* Standardized Compact Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl px-4 py-3 border border-teal-700/80 shadow-sm relative overflow-hidden mb-3">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <LayoutDashboard className="w-24 h-24 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[8.5px] font-mono font-bold uppercase tracking-wider">
                    📊 Executive Control Tower
                  </span>
                  <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[8.5px] font-mono font-bold uppercase tracking-wider">
                    Institutional Overview
                  </span>
                </div>
              </div>
              <h2 className="text-base font-bold tracking-tight text-teal-300 font-sans">
                {profile.name} Suite & Dashboard
              </h2>
              <p className="text-slate-300 max-w-4xl text-[11px] leading-tight font-medium">
                Access college-wide analytics, manage active admissions and lecturer ratios, oversee semester academic progress indices, and audit daily fee collections.
              </p>

              {/* Kenyan TVETA & Higher Education Classifications badge bar */}
              <div className="pt-1.5 flex flex-wrap items-center gap-1 border-t border-teal-700/40 mt-1.5">
                <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase">
                  {profile.educationSystem === "tertiary" || profile.educationSystem === "cbc" || profile.educationSystem === "844" || profile.educationSystem === "dual"
                    ? "TVET & Modular College Curriculum"
                    : profile.educationSystem === "cambridge"
                    ? "Cambridge Higher & Vocational Track"
                    : "TVET & Modular College Curriculum"}
                </span>
                {profile.cambridgeCentreNumber && (
                  <span className="bg-amber-500/20 text-amber-200 border border-amber-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase font-mono">
                    CIE Centre: {profile.cambridgeCentreNumber}
                  </span>
                )}
                <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase">
                  {profile.schoolCategory === "private" ? "Private TVET College" : profile.schoolCategory === "public-national" ? "National TVET Institute" : profile.schoolCategory === "public-extra-county" ? "Public Polytechnic" : "Registered TVET Institution"}
                </span>
                <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase">
                  {profile.schoolType === "boarding" ? "Hostel & Resident" : profile.schoolType === "day" ? "Day Campus" : profile.schoolType === "tertiary" ? "Hostel & Day Campus" : "Campus Resident & Day"}
                </span>
                <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase">
                  {profile.genderType === "co-ed" ? "Co-Educational College" : "Co-Educational"}
                </span>
                {profile.nemisCode && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold font-mono">
                    TVETA/REG: {profile.nemisCode}
                  </span>
                )}
                {profile.moeRegNumber && (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold font-mono">
                    MoE: {profile.moeRegNumber}
                  </span>
                )}
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wide flex items-center gap-1 sm:ml-auto">
                  <span>🛡️</span> TVETA & MoE Compliant
                </span>
              </div>
            </div>
          </div>

          {/* Academic Calendar Header banner from screenshot */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-5 flex flex-col md:flex-row justify-between items-start md:items-center shadow-2xs gap-4 relative overflow-hidden">
            <div>
              <h3 className="font-extrabold text-[#111827] text-base font-serif">
                Semester 1 2026 — Academic Calendar
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Active academic monitoring, modular course unit layout, and lecture slots.
              </p>
            </div>
            <div className="flex items-center gap-8 pr-4">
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
                <span className="text-3xl font-extrabold text-amber-600 font-serif">70%</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Fee collected</p>
              </div>
            </div>
          </div>

          {/* Metric cards row: 4 beautiful summary KPI cards for school health snapshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* 1. Total Students Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[145px] transition-all hover:shadow-md hover:border-blue-300">
              <div className="flex items-start justify-between">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                  ▲ +24 enrolled
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">{totalStudents}</h3>
                <p className="text-xs font-bold text-slate-800">Total Students</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Diploma & Modular Certificate Cohorts • Active Scholars</p>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500" />
            </div>

            {/* 2. Attendance Rate Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[145px] transition-all hover:shadow-md hover:border-teal-300">
              <div className="flex items-start justify-between">
                <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl border border-teal-100">
                  <UserCheck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                  ✓ Above 95% target
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">{attendancePercentage}%</h3>
                <p className="text-xs font-bold text-slate-800">Attendance %</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Today's active student participation</p>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-teal-500" />
            </div>

            {/* 3. Pending Fee Balances Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[145px] transition-all hover:shadow-md hover:border-amber-300">
              <div className="flex items-start justify-between">
                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
                  <CreditCard className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100/50 flex items-center gap-0.5">
                  ▼ KES 42K in arrears
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">
                  KES {pendingFees.toLocaleString()}
                </h3>
                <p className="text-xs font-bold text-slate-800">Pending Fee Balances</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Outstanding institutional collections</p>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-500" />
            </div>

            {/* 4. Staff On-Duty Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[145px] transition-all hover:shadow-md hover:border-rose-300">
              <div className="flex items-start justify-between">
                <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                  ✓ 100% operations active
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">
                  {staffOnDutyCount} / {totalActiveStaffCount}
                </h3>
                <p className="text-xs font-bold text-slate-800">Staff On-Duty</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Teaching & Admin present today</p>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-rose-500" />
            </div>

          </div>

          {/* 📋 PRINCIPAL ACTION CENTRE & PERSISTENT TO-DO LIST */}
          {isPrincipal && (
            <div id="principal-todo-widget" className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs space-y-6 animate-fadeIn">
              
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
                        const isOverdue = !todo.completed && todo.dueDate < "2026-06-12";
                        const isDueToday = !todo.completed && todo.dueDate === "2026-06-12";
                        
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
                                        📁 {todo.category}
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
            
            {/* Left Bento: Curriculum progress taking 3 cols */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm font-serif">Curriculum Progress</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Dept. syllabus completion • Term 1</p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-600 font-semibold px-2.5 py-1 rounded-full">
                  Week 14 / 20
                </span>
              </div>

              {/* Progress circles grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                <SubjectCircularProgress percent={84} letter="A-" title="Mathematics" avg="Avg 81.2%" strokeColor="#3b82f6" />
                <SubjectCircularProgress percent={76} letter="B+" title="Sciences" avg="Avg 79.4%" strokeColor="#00a2e8" />
                <SubjectCircularProgress percent={87} letter="A" title="English" avg="Avg 84.6%" strokeColor="#f59e0b" />
                <SubjectCircularProgress percent={68} letter="B" title="Humanities" avg="Avg 72.1%" strokeColor="#8b5cf6" />
                <SubjectCircularProgress percent={80} letter="A-" title="Arts & Music" avg="Avg 82.3%" strokeColor="#06b6d4" />
                <SubjectCircularProgress percent={60} letter="B-" title="PE & Sport" strokeColor="#ec4899" avg="Avg 75.8%" />
              </div>
            </div>

            {/* Right Bento: School Events list taking 2 cols */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm font-serif">School Events</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Upcoming calendar • April-June</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("events")}
                    className="bg-[#1e3a8a] hover:bg-[#172e6b] text-white text-[11px] font-bold py-1 px-3 rounded-full flex items-center gap-1 transition-colors shadow-xs"
                  >
                    <span>+ Add Event</span>
                  </button>
                </div>

                {/* Staggered beautiful vertical event lines */}
                <div className="space-y-4">
                  {[
                    { date: "14", month: "APR", title: "TVETA / KNEC Modular Examinations Begin", desc: "Engineering, Business Studies, ICT • Main Examination Hall", tag: "Exam", tagStyle: "bg-rose-50 text-rose-600" },
                    { date: "17", month: "APR", title: "Academic & Career Guidance Consultation Day", desc: "Diploma & Certificate Scholars • 8:00 AM - 4:00 PM", tag: "Mentorship", tagStyle: "bg-blue-50 text-blue-600" },
                    { date: "24", month: "APR", title: "Inter-College TVET Athletics & Technical Fair", desc: "County TVET Games & Innovations • All Departments", tag: "Sports", tagStyle: "bg-indigo-50 text-indigo-600" },
                    { date: "02", month: "MAY", title: "National TVET Drama & Cultural Festival", desc: "Creative Arts & Music Performance • Assembly Hall", tag: "Arts", tagStyle: "bg-purple-50 text-purple-600" },
                    { date: "01", month: "MAY", title: "Labour Day Public Holiday", desc: "College closed • National Public Holiday", tag: "Holiday", tagStyle: "bg-amber-50 text-amber-600" },
                    { date: "12", month: "MAY", title: "College Council & Academic Board Meeting", desc: "Institutional Development Strategic Planning • Executive Boardroom", tag: "Meeting", tagStyle: "bg-slate-100 text-slate-600" },
                  ].map((evt, idx) => (
                    <div key={idx} className="flex items-start gap-3 group hover:bg-slate-50/50 p-1.5 rounded-lg transition-colors">
                      {/* Date Block */}
                      <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] text-slate-400 font-bold leading-none uppercase">{evt.month}</span>
                        <span className="text-sm font-extrabold text-slate-800 leading-none mt-1 font-serif">{formatDate(evt.date)}</span>
                      </div>
                      
                      {/* Content block */}
                      <div className="flex-1 min-w-0 pr-1">
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug truncate group-hover:text-blue-700 transition-colors">
                            {evt.title}
                          </h4>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{evt.desc}</p>
                      </div>

                      {/* Tag pill */}
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ${evt.tagStyle}`}>
                        {evt.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Secondary Bento block for charts & announcements */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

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
                  const appsList = DongleScholarDatabase.get<any[]>("applicants") || [];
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

      {/* 💵 ACCOUNTANT / BURSAR DASHBOARD VIEW */}
      {role === "Accountant / Bursar" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-xl p-4 border border-emerald-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <CreditCard className="w-36 h-36 text-emerald-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-emerald-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  💵 Financial Control Portal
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

      {/* 📚 LIBRARIAN DASHBOARD VIEW */}
      {role === "Librarian" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-xl p-4 border border-indigo-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <BookOpen className="w-36 h-36 text-indigo-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-indigo-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  📚 Library Desk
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  {bookIssues.filter(bi => bi.status === "Issued" && bi.dueDate < "2026-06-12").length} Overdue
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

      {/* 📦 STORE MANAGER DASHBOARD VIEW */}
      {(role === "Store Manager" || role === "Inventory Officer") && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white rounded-xl p-4 border border-blue-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Briefcase className="w-36 h-36 text-blue-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-blue-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  📦 Asset Operations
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  {DongleScholarDatabase.get<any[]>("assets")?.length || 18} Assets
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
                  {DongleScholarDatabase.get<any[]>("inventory")?.length || 34} Items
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
                  {DongleScholarDatabase.get<any[]>("procurement_requisitions")?.length || 8} Reqs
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
                <h3 className="text-xl font-black text-rose-700 font-serif">3 Items</h3>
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
                {(DongleScholarDatabase.get<any[]>("assets") || []).slice(0, 5).map((a, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <div>
                      <strong className="text-slate-800 block truncate w-48">{a.name}</strong>
                      <span className="text-[10px] text-slate-400">Code: {a.code} • Loc: {a.location}</span>
                    </div>
                    <span className="text-slate-500 font-semibold shrink-0 ml-2">{a.condition || "Good"}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Low stock indicators */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Stock Alerts & Buf</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-rose-950 block">Chalk boxes</strong>
                      <span className="text-[10px] text-rose-500">Academic Core supplies</span>
                    </div>
                    <span className="text-rose-700 font-extrabold font-mono text-[10px] shrink-0 ml-2">Qty: 2 Left</span>
                  </div>
                  <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-amber-950 block">Printer paper reams</strong>
                      <span className="text-[10px] text-amber-500">Administration office supplies</span>
                    </div>
                    <span className="text-amber-700 font-extrabold font-mono text-[10px] shrink-0 ml-2">Qty: 8 Left</span>
                  </div>
                  <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-rose-950 block">Laboratory Acid</strong>
                      <span className="text-[10px] text-rose-500">Sciences lab equipment</span>
                    </div>
                    <span className="text-rose-700 font-extrabold font-mono text-[10px] shrink-0 ml-2">Qty: 1 Left</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚌 TRANSPORT MANAGER DASHBOARD VIEW */}
      {role === "Transport Manager" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Bus className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  🚌 Transit Systems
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Vehicles */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                  <Bus className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">Fleet</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">4 Active Buses</h3>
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
                <h3 className="text-xl font-black text-emerald-900 font-serif">82%</h3>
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
                    <span className="text-emerald-700 font-extrabold text-[10px] shrink-0 ml-2">✓ Active</span>
                  </div>
                  <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-emerald-950 block">KA-SHULE-BUS02 (50 Seater)</strong>
                      <span className="text-[10px] text-emerald-600">Route B: Kiambu-Limuru Road</span>
                    </div>
                    <span className="text-emerald-700 font-extrabold text-[10px] shrink-0 ml-2">✓ Active</span>
                  </div>
                  <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-amber-950 block">KA-SHULE-VAN03 (16 Seater)</strong>
                      <span className="text-[10px] text-amber-600">Route C: Westlands-Lavington loop</span>
                    </div>
                    <span className="text-amber-700 font-extrabold text-[10px] shrink-0 ml-2">⚙ Servicing</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🛏️ HOSTEL WARDEN DASHBOARD VIEW */}
      {role === "Hostel Warden" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 text-white rounded-xl p-4 border border-sky-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Bed className="w-36 h-36 text-sky-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-sky-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  🛏️ Boarding Control
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Hostel Warden Desk
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-sky-300 font-sans">
                Dormitory Bed Allocation & Boarders Monitor
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Review boarding wing allocations, manage bed capacity configurations, monitor check-in roll-calls, and audit boarding welfare and safety standards.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Dorms */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Bed className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Dorms</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{dorms.length} Dormitories</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Dormitory Wings</p>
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
                <p className="text-[11px] font-bold text-slate-800 mt-1">Bed Occupancy Rate</p>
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
                <p className="text-[11px] font-bold text-slate-800 mt-1">Registered Bed Spaces</p>
              </div>
            </div>

            {/* Active boarders */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Boarders</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-sky-800 font-serif">
                  {beds.filter(b => b.occupiedByStudentId).length} Boarders
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Active Boarding Students</p>
              </div>
            </div>
          </div>

          {/* Lower Layout Split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Dormitory Summary */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Dormitory Capacity Matrix</h4>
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
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Boarding welfare Alerts</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <strong className="text-slate-800 block">Daily Rollcall Status</strong>
                    <span className="text-[10px] text-emerald-600 mt-1 block">✓ All boarders present on evening rollcall checking.</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <strong className="text-slate-800 block">Kilimanjaro Dorm inspection</strong>
                    <span className="text-[10px] text-amber-600 mt-1 block">▲ Minor window frame issue reported in Cubicle 3. Passed to facility maintenance.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ⚕️ CLINIC NURSE DASHBOARD VIEW */}
      {role === "Nurse / Clinic Officer" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <ShieldAlert className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  ⚕️ Clinic Diary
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  {clinic.filter(v => v.visitDate === "2026-06-12" || v.visitDate.includes("06-12")).length || 1} Visits Today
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
                <h3 className="text-xl font-black text-indigo-900 font-serif">4 Students</h3>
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
                <h3 className="text-xl font-black text-emerald-900 font-serif">100%</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Visits fully Discharged</p>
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
                {clinic.slice(-5).reverse().map((c) => {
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
                })}
              </div>
            </div>

            {/* Medical allergy alert indicator card */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Critical Medical Conditions</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs">
                    <strong className="text-amber-950 block">Kelvin Kuria Kamau (S-01)</strong>
                    <span className="text-[10px] text-amber-800 mt-0.5 block">Condition: Mild Asthma • Emergency Inhaler in Dorm.</span>
                  </div>
                  <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs">
                    <strong className="text-amber-950 block">Zuri Kiprop (S-03)</strong>
                    <span className="text-[10px] text-amber-800 mt-0.5 block">Condition: Peanut Allergy • EpiPen kept at Clinic Front-desk.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 📞 RECEPTIONIST DASHBOARD VIEW */}
      {role === "Receptionist" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <UserCheck className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  📞 Reception Console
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  {DongleScholarDatabase.get<any[]>("visitor_gate_book")?.length || 4} Checked In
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
                  {DongleScholarDatabase.get<any[]>("inquiries")?.length || 6} Inquiries
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Telephone Inquiry Logs</p>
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
                <h3 className="text-xl font-black text-amber-700 font-serif">2 Parcels</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Awaiting Student Pick-Up</p>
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
                <h3 className="text-xl font-black text-emerald-800 font-serif">3 Scheduled</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Consultation Appointments</p>
              </div>
            </div>
          </div>

          {/* Lower layout split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Inquiries list */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Telephone Calls & Inquiries</h4>
                <button type="button" onClick={() => onNavigate("reception")} className="text-teal-700 font-bold text-xs">
                  Front Office Desk
                </button>
              </div>
              <div className="space-y-3">
                {((DongleScholarDatabase.get<any[]>("inquiries") || []).slice(-5).reverse()).map((inq, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <div>
                      <strong className="text-slate-800 block truncate w-48">{inq.parentName || inq.callerName || "Inquirer"}</strong>
                      <span className="text-[10px] text-slate-400">Issue: {inq.natureOfInquiry || inq.details}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0 ml-2">{formatDate(inq.date || "2026-06-12")}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Visitor check-in block */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Active Gate Entries</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <strong className="text-slate-800 block">David Kamau Kuria</strong>
                    <span className="text-[10px] text-slate-400">Entry Time: 09:14 AM • Purpose: Fees consultation</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <strong className="text-slate-800 block">Zuri Kiprop Guardian</strong>
                    <span className="text-[10px] text-slate-400">Entry Time: 10:32 AM • Purpose: Medical check picking</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🛡️ SECURITY GUARD DASHBOARD VIEW */}
      {role === "Security Guard" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-xl p-4 border border-emerald-700 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Shield className="w-36 h-36 text-emerald-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-emerald-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  🛡️ Security Console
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
                      return 1;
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
                      return 3;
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
                          Checkout ➡️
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

      {/* 🛡️ SYSTEM AUDITOR DASHBOARD VIEW */}
      {role === "System Auditor" && (
        <div className="space-y-6 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-xl p-4 border border-indigo-700 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Shield className="w-36 h-36 text-indigo-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-indigo-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  🛡️ Audit Ledger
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                    <span className="bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 mt-0.5">{log.timestamp}</span>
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

      {/* 🧑‍🏫 TEACHER (MWALIMU) DASHBOARD VIEW */}
      {isTeacherRole && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header context controller */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Mock Teacher Account Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Logged-in Mock Teacher Account:</h3>
            </div>
            <select
              id="dashboard-teacher-selector"
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="bg-white border border-gray-300 p-1.5 text-xs rounded-lg font-bold text-slate-800 shadow-2xs outline-none focus:border-indigo-500"
            >
              {staff
                .filter((st) => st.type === "Teaching")
                .map((st) => (
                  <option key={st.id} value={st.id}>
                    {formatTeacherName(st.fullName, st.gender)} ({st.role})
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
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  👨‍🏫 Mwalimu Staff Portal
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Academic Console
                </span>
                {classesInCharge.length > 0 && (
                  <span className="bg-emerald-500 text-white border border-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 shadow-3xs animate-pulse">
                    🏫 Class Teacher: {classesInCharge.map(c => c.name).join(", ")}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

          {/* 👩‍🏫 COURSE ADVISER VS LECTURER DIFFERENTIATION PORTAL */}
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
                    🎓 Dedicated Course Adviser Administration Panel ({classesInCharge[0].name})
                  </h3>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold font-mono px-2 py-0.5 rounded uppercase">
                  Authorized Cohort: {classesInCharge[0].name}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 font-medium">
                As the designated <strong>Course Adviser</strong> of {classesInCharge[0].name}, you have administrative oversight. Select a student below to audit their consolidated profile, insert global semester comments, and affix your digital signature key to finalize the academic transcript ledger.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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

                    const parentsList: Parent[] = DongleScholarDatabase.get<Parent[]>("parents") || [];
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
                            disabled={isNonAcademicRole || !["Class Teacher", "Teacher", "Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean"].includes(role)}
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
                                DongleScholarDatabase.logAction(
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
                    ✓ Enjoy your free hours! No outstanding timetabling substitutions of sick colleagues allocated.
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
            </div>
          </div>
        </div>
      )}

      {/* 👪 GUARDIAN (PARENT) DASHBOARD VIEW */}
      {isParentRole && (
        <div className="space-y-6 animate-fadeIn">
          {/* Top selection tools */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Mock Guardian Account Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Logged-in Mock Guardian Account:</h3>
            </div>
            <select
              id="dashboard-parent-selector"
              value={selectedParentId}
              onChange={(e) => setSelectedParentId(e.target.value)}
              className="bg-white border border-gray-300 p-1.5 text-xs rounded-lg font-bold text-slate-800 shadow-2xs outline-none focus:border-indigo-500"
            >
              <option value="P-01">John Kamau Kuria (Kelvin KuriaMS-0101 & Joy Kuria MS-0103)</option>
              <option value="P-02">Faith Chepkemoi / Mr Kiprop (Mercy Chebet MS-0102)</option>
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
                  👪 Guardian Portal Ledger
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Family Directory
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Welcome back, {currentParent?.fullName || "Guardian"}!
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Review your children's outstanding financial fee bills, check their daily lesson roll-call summaries, and track boarding/transport logistics.
              </p>
            </div>
          </div>

          {/* Parent KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">My children</p>
                <h3 className="text-lg font-bold text-slate-800">{linkedStudents.length} Students</h3>
                <span className="text-[10px] text-emerald-500 font-semibold block">Registered with school</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <Bus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">School Transit Route</p>
                <h3 className="text-md font-bold text-slate-800">Active assigned</h3>
                <span className="text-[10px] text-blue-500 font-semibold block">M-Pesa transport linked</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Boarding Status</p>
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
                    An automated finance notification notice has been generated for your student account. Total outstanding fee balance across linked children: <strong>KES {parentalOutstanding.toLocaleString()}</strong>.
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
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">Guardian Immediate Actions</h4>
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
                <Smartphone className="w-4 h-4 text-emerald-200" /> 📱 Push STK for M-Pesa Payment
              </button>
              <button
                type="button"
                id="parent-link-fees"
                onClick={() => onNavigate("finance_ledger")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" /> Fees Ledgers & Invoices
              </button>
              <button
                type="button"
                id="parent-link-transport"
                onClick={() => onNavigate("transport")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Bus className="w-3.5 h-3.5 text-blue-500" /> View Bus Transit Stop Schedules
              </button>
            </div>
          </div>

          {/* Core Content of Parent dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Column: Children list & Fee Bill accounts */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  My Children Profiles & Active Streams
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

                <div className="space-y-6">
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
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Stream Rank</span>
                            <strong className="text-indigo-800 text-sm font-mono block mt-0.5">
                              Position #{studentRankInfo.streamRank}
                            </strong>
                            <span className="text-[8px] text-slate-400 block mt-0.5">within stream group</span>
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
                            ✓ {attendItem.status} {attendItem.remarks ? `(${attendItem.remarks})` : ""}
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
                            📨 Autogenerated SMS alert dispatched to Guardian smartphone.
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 text-center bg-emerald-50 text-[11px] text-emerald-800 font-semibold rounded-lg border border-emerald-100">
                    ✓ Clean behavior track. No discipline reports, detention lists, or SMS conduct alerts filed. Keep up the great character!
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
            </div>
          </div>
        </div>
      )}

      {/* 🧑‍🎓 STUDENT (MWANAFUNZI) DASHBOARD VIEW */}
      {isStudentRole && (
        <div className="space-y-6 animate-fadeIn">
          {/* Top Selection tool */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div className="max-w-md">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Mock Student Account Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Logged-in Mock Student Account:</h3>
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
                  🎒 Mwanafunzi Locker Room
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
                      Your account has an outstanding fee balance of <strong>KES {bal.toLocaleString()}</strong>. An automated notification entry has been dispatched to your guardian and logged in your portal feed.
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
                  <strong>Admission No:</strong> {currentStudent?.admissionNo} | <strong>Stream:</strong> {studentCardClass} - {studentCardStream}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100 md:min-w-[400px]">
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">GENDER</span>
                <strong className="text-slate-800 font-semibold">{currentStudent?.gender}</strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">DATE OF BIRTH</span>
                <strong className="text-slate-805 font-semibold font-mono">{formatDate(currentStudent?.dateOfBirth)}</strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">HEALTH ALLERGIES</span>
                <strong className="text-rose-600 font-semibold truncate block max-w-[130px]">{currentStudent?.medicalInfo?.allergies?.join(", ") || "None"}</strong>
              </div>
            </div>
          </div>

          {/* Student Quick links */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">My Portal Fast Links</h4>
            <div className="flex flex-wrap gap-2.5">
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
                            ✓ {issue.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200 text-xs text-slate-505">
                    📖 Your library bag is empty! You have zero issued books or outstanding overdue files.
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
                    <Bed className="w-4 h-4 text-purple-600" /> Dorm & Room
                  </h4>
                  {studentBed ? (
                    <div className="space-y-1 text-slate-600 text-xs leading-relaxed">
                      <p><strong>Dormitory:</strong> {studentDorm?.name || "Boarding Hall"}</p>
                      <p><strong>Room Number:</strong> {studentBed.roomNumber}</p>
                      <p><strong>Bed Assigned:</strong> Bed {studentBed.bedNumber}</p>
                      <p className="text-[10px] text-gray-400 font-semibold pt-1">Warden: {studentDorm?.wardenName || "Assigned warden"}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 leading-relaxed">Not allocated to boarding hostels. Dayscholar status active.</p>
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
                      <p className="text-[10px] text-emerald-700 font-semibold pt-1">✓ Monthly transit fee cleared</p>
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
                          <span className="text-rose-700 font-bold block text-[10px] mt-0.5">⚠️ Allergies Logged: {studentMealSub.allergyDetails}</span>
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
                              🥞 {meal.breakfast} | 🍛 {meal.lunch} | 🍲 {meal.dinner}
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
                    const isFeeNotice = ann.title.includes("Fee Balance Overdue") || ann.title.includes("URGENT");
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
            </div>
          </div>
        </div>
      )}

      {/* VIEW OFFICIAL ACADEMIC TRANSCRIPT OVERLAY MODAL */}
      {viewingChildId && (() => {
        const child = students.find(s => s.id === viewingChildId);
        if (!child) return null;
        const registeredSchools = DongleScholarDatabase.get<any[]>("registered_schools") || [];
        const childSchoolId = (child as any)?.schoolId;
        const childSchoolName = (child as any)?.schoolName;
        const matchedChildSchool = registeredSchools.find(
          (sch) => (childSchoolId && sch.id === childSchoolId) || (childSchoolName && sch.name === childSchoolName)
        );
        const childSchoolProfile = matchedChildSchool || profile;

        const studentRankings = getStudentRankings(child.classId, "All", parentSelectedExamId);
        const studentRankInfo = studentRankings.find(r => r.studentId === child.id);
        if (!studentRankInfo) return null;
        const studentClass = classes.find(c => c.id === child.classId)?.name || child.classId;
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
                    ✕ Close
                  </button>
                </div>
              </div>

              {/* Actual Academic Transcript sheet */}
              <div className="p-6 md:p-8 space-y-6 relative bg-linear-to-b from-slate-50/20 to-white">
                {/* Specific School Logo Watermark placed at middle of document (opacity reduced so fonts/text are clearly seen) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
                  <div className="opacity-[0.06] transform scale-125 flex items-center justify-center">
                    <SchoolLogo logoUrl={childSchoolProfile.logoUrl} size={300} className="w-80 h-80 object-contain" />
                  </div>
                </div>

                {/* Official Document Header */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b-2 border-double border-slate-400 relative z-10">
                  <div className="flex items-center gap-4">
                    <SchoolLogo logoUrl={childSchoolProfile.logoUrl} className="w-14 h-14 flex-shrink-0" />
                    <div className="text-center md:text-left">
                      <h2 className="text-lg font-black text-slate-900 tracking-tight leading-none uppercase">
                        {childSchoolProfile.name || "EASTPORT INTERNATIONAL COLLEGE"}
                      </h2>
                      <p className="text-[10px] font-bold text-amber-600 uppercase mt-1">
                        "{childSchoolProfile.motto || "Excellence in Tertiary Education, Leadership & Innovation"}"
                      </p>
                      <p className="text-[9px] text-slate-600 font-mono mt-0.5 font-sans leading-relaxed">
                        TVETA Accredited Institution • TVETA/MIS/2018/3421 • KNEC Examination Center<br />
                        {childSchoolProfile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"} | Tel: {childSchoolProfile.phone || "+254 757 478 077 / +254 787 185 959"}<br />
                        Email: {childSchoolProfile.email || "eastportinternationalcollege@gmail.com"} | Web: {childSchoolProfile.website || "www.eastportinternationalcollege.co.ke"}
                      </p>
                    </div>
                  </div>
                  <div className="text-center md:text-right border-l-0 md:border-l md:pl-4 border-slate-200">
                    <span className="text-[9px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                      Certified Academic Transcript
                    </span>
                    <p className="text-xs font-extrabold text-slate-800 mt-2 font-mono">Exam: {activeExamName}</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">Printed: {new Date().toLocaleDateString("en-KE")}</p>
                  </div>
                </div>

                {/* Student Particulars Metadata Roster with Photo */}
                <div className="flex flex-col sm:flex-row gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs items-center sm:items-stretch">
                  <div className="flex flex-col items-center shrink-0 justify-center">
                    <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border border-slate-300 bg-white shadow-xs shrink-0">
                      <img
                        src={getProfilePhotoUrl(child.fullName, child.gender, "student", child.photoUrl)}
                        alt={child.fullName}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="text-[8px] font-black tracking-wider text-slate-400 uppercase mt-1">Student Photo</span>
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
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Form / Class Cohort</span>
                      <strong className="text-slate-800 block mt-0.5 text-xs md:text-sm">{studentClass} — Stream {studentStream}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Enrollment Mode</span>
                      <strong className="text-slate-800 block mt-0.5 text-xs md:text-sm uppercase">Full-Time Regular Student</strong>
                    </div>
                  </div>
                </div>

                {/* Academic Marks Table */}
                <div className="overflow-hidden border border-slate-200 rounded-xl bg-white shadow-xs">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead>
                      <tr className="bg-slate-100 text-slate-705 font-bold border-b border-slate-200">
                        <th className="p-3 font-sans">Course Unit Title</th>
                        <th className="p-3 font-sans">Framework</th>
                        <th className="p-3 text-center font-sans">Score / Marks</th>
                        <th className="p-3 text-center font-sans">Letter Grade</th>
                        <th className="p-3 font-sans hidden md:table-cell">Remarks / Unit Progress</th>
                        <th className="p-3 text-right font-sans">Lecturer / Instructor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {subjects.map((sub, index) => {
                        const score = studentRankInfo.subjectScores[sub.id] || 0;
                        const gradeInfo = calculateGradeByCurriculum(score, sub.curriculumType);
                        const matchedMark = examMarks.find(
                          m => m.studentId === child.id && m.examId === parentSelectedExamId && m.subjectId === sub.id
                        );

                        // Dynamic teacher lookup
                        const alloc = teacherSubjects.find(a => a.subjectId === sub.id && a.classId === child.classId);
                        const tProfile = alloc ? staff.find(st => st.id === alloc.staffId) : null;
                        const teacherName = tProfile ? formatTeacherName(tProfile.fullName, tProfile.gender) : "Educator";

                        return (
                          <tr key={sub.id} className={index % 2 === 0 ? "bg-white" : "bg-slate-50/40"}>
                            <td className="p-3 font-black text-slate-900 text-xs md:text-sm">{sub.name}</td>
                            <td className="p-3 font-mono text-[9px] text-slate-400 uppercase font-extrabold">{sub.curriculumType}</td>
                            <td className="p-3 text-center font-mono font-black text-slate-900 text-xs md:text-sm">{score}%</td>
                            <td className="p-3 text-center font-mono font-black text-indigo-700 text-xs md:text-sm bg-indigo-50/20">{gradeInfo.grade}</td>
                            <td className="p-3 text-slate-600 italic hidden md:table-cell text-xs">
                              {matchedMark ? matchedMark.remarks || "Satisfactory progress." : `${gradeInfo.remarks} standard curriculum progress.`}
                            </td>
                            <td className="p-3 text-right text-slate-500 font-medium text-[11px]">{teacherName}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Score Summaries Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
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

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <h5 className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">
                      Class Placement Rankings
                    </h5>
                    <div className="grid grid-cols-2 gap-3 text-xs leading-none pt-1">
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Form / Class Position:</span>
                        <strong className="text-slate-900 text-xs md:text-sm font-black">Rank Position #{studentRankInfo.classRank}</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Stream Position:</span>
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
                <div className="border-t border-dashed border-slate-300 pt-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-xs text-slate-500 font-sans">
                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Class Teacher Remarks & Signature</span>
                    <div className="h-12 flex items-center justify-center relative w-full">
                      <span className="font-serif italic text-slate-700 text-base opacity-85 select-none">J. Kiprop</span>
                      <div className="absolute border-b border-indigo-400/20 w-3/4 bottom-1"></div>
                    </div>
                    <strong className="text-slate-805 text-[11px] font-semibold">Mr. Julius Kiprop</strong>
                  </div>

                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/50 rounded-xl border border-slate-100 relative overflow-hidden">
                    <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Digital Verification Seal</span>
                    <div className="h-12 flex items-center justify-center relative w-full">
                      <div className="w-10 h-10 rounded-full border-2 border-dashed border-emerald-600 flex items-center justify-center text-[7px] font-mono font-bold text-emerald-700 p-1 text-center rotate-12 leading-tight bg-emerald-50/30">
                        MY SHULE SEAL
                      </div>
                    </div>
                    <strong className="text-emerald-700 text-[10px] font-mono tracking-widest uppercase">Verified Authentic</strong>
                  </div>

                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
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
        schoolName={profile.name || "Eastport International College"}
      />
    </div>
  );
}
