/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import TimetablingView from "./components/TimetablingView";
import ModuleViewsController from "./components/ModuleViewsController";
import ReportCardStandalonePage from "./components/ReportCardStandalonePage";
import MarksAuditStandalonePage from "./components/MarksAuditStandalonePage";
import LoginView from "./components/LoginView";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { NotificationPopover, getRoleNotifications } from "./components/NotificationPopover";
import { RoleIcon } from "./components/RoleIcon";
import SupabaseConnectModal from "./components/SupabaseConnectModal";
import VpsDatabaseDiagnosticWidget from "./components/VpsDatabaseDiagnosticWidget";
import { UserProfileModal } from "./components/UserProfileModal";
import { getProfilePhotoUrl } from "./lib/avatarUtils";
import { isSupabaseConfigured } from "./lib/supabase";
import { evaluateSystemExecutionMode } from "./lib/apiMode";
import { getRealtimeSocket, joinRoleChannel } from "./lib/socketClient";
import { DTSchoolManagementDatabase, DongleScholarDatabase, INITIAL_ROLE_PERMISSIONS, INITIAL_DAYS, INITIAL_MEALS } from "./db";
import { getSchoolBrandOptions } from "./lib/logoPresets";
import {
  UserRole,
  UserAccount,
  StudentStatus,
  Applicant,
  Student,
  Parent,
  Staff,
  AcademicYear,
  Term,
  SchoolClass,
  ClassStream,
  Subject,
  Classroom,
  TimetablePeriod,
  TimetableDay,
  TimetableEntry,
  TeacherAvailability,
  TeacherWorkload,
  RoomAllocation,
  SubjectLessonRequirement,
  TimetableConflict,
  TimetableVersion,
  SubstituteLesson,
  StudentClassAttendance,
  Exam,
  ExamMark,
  GradeScale,
  FeeCategory,
  FeeStructure,
  StudentFeeBill,
  FeeReceipt,
  SchoolExpense,
  Announcement,
  DirectMessage,
  Book,
  BookIssue,
  SchoolAsset,
  TransportVehicle,
  TransportRoute,
  StudentTransportAssignment,
  Dormitory,
  DormBed,
  DisciplineIncident,
  ClinicVisit,
  MealPlan,
  StudentMealSubscription,
  SchoolFile,
  SystemAuditLog,
  SchoolProfile,
  StaffAttendance,
  TeacherSubjectAllocation,
  Assignment,
  AssignmentSubmission,
  SchoolEvent,
  EventParticipant
} from "./types";
import { GraduationCap, Bell, Shield, Calendar, Server, HelpCircle, Monitor, Search, ChevronDown, Plus, Menu, Building, RefreshCw, AlertTriangle, CheckCircle2, Database, Globe, Lock as LockIcon, X, Command, CornerDownLeft, ArrowUp, ArrowDown, User, Mail, Phone, MapPin, LogOut, Wifi, WifiOff, Zap, Radio } from "lucide-react";

export default function App() {
  // 1. Initialize DB parameters synchronously before loading state
  DongleScholarDatabase.initialize();

  // 2. Load React States with local persisted tables on mount
  const [profile, setProfile] = useState<SchoolProfile>(() => DongleScholarDatabase.get<SchoolProfile>("profile"));
  const [years, setYears] = useState<AcademicYear[]>(() => DongleScholarDatabase.get<AcademicYear[]>("years"));
  const [terms, setTerms] = useState<Term[]>(() => DongleScholarDatabase.get<Term[]>("terms"));
  const [classes, setClasses] = useState<SchoolClass[]>(() => DongleScholarDatabase.get<SchoolClass[]>("classes"));
  const [streams, setStreams] = useState<ClassStream[]>(() => DongleScholarDatabase.get<ClassStream[]>("streams"));
  const [subjects, setSubjects] = useState<Subject[]>(() => DongleScholarDatabase.get<Subject[]>("subjects"));
  const [rooms, setRooms] = useState<Classroom[]>(() => DongleScholarDatabase.get<Classroom[]>("rooms"));
  const [staff, setStaff] = useState<Staff[]>(() => DongleScholarDatabase.get<Staff[]>("staff"));
  const [parents, setParents] = useState<Parent[]>(() => DongleScholarDatabase.get<Parent[]>("parents"));
  const [students, setStudents] = useState<Student[]>(() => DongleScholarDatabase.get<Student[]>("students"));
  const [applicants, setApplicants] = useState<Applicant[]>(() => DongleScholarDatabase.get<Applicant[]>("applicants"));
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubjectAllocation[]>(() => DongleScholarDatabase.get<TeacherSubjectAllocation[]>("teacher_subjects"));

  // Timetabling
  const [periods, setPeriods] = useState<TimetablePeriod[]>(() => DongleScholarDatabase.get<TimetablePeriod[]>("timetable_periods"));
  const [days, setDays] = useState<TimetableDay[]>(() => {
    const existing = DongleScholarDatabase.get<TimetableDay[]>("timetable_days");
    if (!existing || existing.length === 0) return INITIAL_DAYS;
    const hasSat = existing.some((d) => d.name.toLowerCase() === "saturday");
    const hasSun = existing.some((d) => d.name.toLowerCase() === "sunday");
    if (!hasSat || !hasSun) {
      const updated = [...existing];
      if (!hasSat) updated.push({ id: "SAT", name: "Saturday" });
      if (!hasSun) updated.push({ id: "SUN", name: "Sunday" });
      DongleScholarDatabase.save("timetable_days", updated);
      return updated;
    }
    return existing;
  });
  const [entries, setEntries] = useState<TimetableEntry[]>(() => DongleScholarDatabase.get<TimetableEntry[]>("timetable_entries"));
  const [workloads, setWorkloads] = useState<TeacherWorkload[]>(() => DongleScholarDatabase.get<TeacherWorkload[]>("teacher_workload"));
  const [requirements, setRequirements] = useState<SubjectLessonRequirement[]>(() => DongleScholarDatabase.get<SubjectLessonRequirement[]>("subject_requirements"));
  const [substitutes, setSubstitutes] = useState<SubstituteLesson[]>(() => DongleScholarDatabase.get<SubstituteLesson[]>("substitute_lessons"));

  // Remaining lists
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendance[]>(() => DongleScholarDatabase.get<StaffAttendance[]>("staff_attendance"));
  const [studentAttendance, setStudentAttendance] = useState<StudentClassAttendance[]>(() => DongleScholarDatabase.get<StudentClassAttendance[]>("student_attendance"));
  const [exams, setExams] = useState<Exam[]>(() => DongleScholarDatabase.get<Exam[]>("exams"));
  const [examMarks, setExamMarks] = useState<ExamMark[]>(() => {
    const existing = DongleScholarDatabase.get<ExamMark[]>("exam_marks");
    if (!existing || existing.length <= 12) {
      const fullMockMarks: ExamMark[] = [
        // S-01 (Kelvin Kuria Kamau) - EX-01 (Term 1 Mid-Term)
        { id: "M-S01-EX01-MAT", examId: "EX-01", studentId: "S-01", subjectId: "SUB-MAT", marksObtained: 85, remarks: "Outstanding understanding of algebraic concepts." },
        { id: "M-S01-EX01-ENG", examId: "EX-01", studentId: "S-01", subjectId: "SUB-ENG", marksObtained: 78, remarks: "Very good creative writing and comprehension." },
        { id: "M-S01-EX01-KIS", examId: "EX-01", studentId: "S-01", subjectId: "SUB-KIS", marksObtained: 72, remarks: "Good grammar skills, keep practicing." },
        { id: "M-S01-EX01-SCI", examId: "EX-01", studentId: "S-01", subjectId: "SUB-SCI", marksObtained: 80, remarks: "Excellent in science experiment reports." },
        { id: "M-S01-EX01-SOC", examId: "EX-01", studentId: "S-01", subjectId: "SUB-SOC", marksObtained: 75, remarks: "Strong logical historical facts recollection." },
        { id: "M-S01-EX01-AGR", examId: "EX-01", studentId: "S-01", subjectId: "SUB-AGR", marksObtained: 82, remarks: "Great project on soil erosion prevention." },
        { id: "M-S01-EX01-ART", examId: "EX-01", studentId: "S-01", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Superb painting & color blending." },

        // S-01 (Kelvin Kuria Kamau) - EX-02 (Term 1 End-Term Assessment)
        { id: "M-S01-EX02-MAT", examId: "EX-02", studentId: "S-01", subjectId: "SUB-MAT", marksObtained: 89, remarks: "Brilliant growth. Perfect scores in arithmetic." },
        { id: "M-S01-EX02-ENG", examId: "EX-02", studentId: "S-01", subjectId: "SUB-ENG", marksObtained: 81, remarks: "Expressive essay and flawless reading flow." },
        { id: "M-S01-EX02-KIS", examId: "EX-02", studentId: "S-01", subjectId: "SUB-KIS", marksObtained: 76, remarks: "Improved writing skills and Swahili structure." },
        { id: "M-S01-EX02-SCI", examId: "EX-02", studentId: "S-01", subjectId: "SUB-SCI", marksObtained: 84, remarks: "Great analytical skills in biology topics." },
        { id: "M-S01-EX02-SOC", examId: "EX-02", studentId: "S-01", subjectId: "SUB-SOC", marksObtained: 79, remarks: "Active class participator. Keep it up." },
        { id: "M-S01-EX02-AGR", examId: "EX-02", studentId: "S-01", subjectId: "SUB-AGR", marksObtained: 85, remarks: "Demonstrated excellent skills in practicals." },
        { id: "M-S01-EX02-ART", examId: "EX-02", studentId: "S-01", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Creative sculpting project design." },

        // S-02 (Mercy Chebet Kiprop) - EX-01
        { id: "M-S02-EX01-MAT", examId: "EX-01", studentId: "S-02", subjectId: "SUB-MAT", marksObtained: 64, remarks: "Understands formulas, needs more practice speed." },
        { id: "M-S02-EX01-ENG", examId: "EX-01", studentId: "S-02", subjectId: "SUB-ENG", marksObtained: 75, remarks: "Fluent speaker and very imaginative stories." },
        { id: "M-S02-EX01-KIS", examId: "EX-01", studentId: "S-02", subjectId: "SUB-KIS", marksObtained: 68, remarks: "Steady progress, continues to improve Swahili." },
        { id: "M-S02-EX01-SCI", examId: "EX-01", studentId: "S-02", subjectId: "SUB-SCI", marksObtained: 70, remarks: "Well detailed physics project notes." },
        { id: "M-S02-EX01-SOC", examId: "EX-01", studentId: "S-02", subjectId: "SUB-SOC", marksObtained: 66, remarks: "Good conceptualization of Kenyan geography." },
        { id: "M-S02-EX01-AGR", examId: "EX-01", studentId: "S-02", subjectId: "SUB-AGR", marksObtained: 71, remarks: "Very active in garden clearing sessions." },
        { id: "M-S02-EX01-ART", examId: "EX-01", studentId: "S-02", subjectId: "SUB-ART", marksObtained: 3, rubricValue: "Meeting Expectation", remarks: "Great eye for color composition." },

        // S-02 (Mercy Chebet Kiprop) - EX-02
        { id: "M-S02-EX02-MAT", examId: "EX-02", studentId: "S-02", subjectId: "SUB-MAT", marksObtained: 70, remarks: "Good improvement in decimal equations." },
        { id: "M-S02-EX02-ENG", examId: "EX-02", studentId: "S-02", subjectId: "SUB-ENG", marksObtained: 79, remarks: "Top-tier vocabulary use. Keep rising." },
        { id: "M-S02-EX02-KIS", examId: "EX-02", studentId: "S-02", subjectId: "SUB-KIS", marksObtained: 72, remarks: "Commendable effort in Swahili sentence structuring." },
        { id: "M-S02-EX02-SCI", examId: "EX-02", studentId: "S-02", subjectId: "SUB-SCI", marksObtained: 74, remarks: "Shows deep interest in respiratory systems." },
        { id: "M-S02-EX02-SOC", examId: "EX-02", studentId: "S-02", subjectId: "SUB-SOC", marksObtained: 71, remarks: "Engages intelligently in class debates." },
        { id: "M-S02-EX02-AGR", examId: "EX-02", studentId: "S-02", subjectId: "SUB-AGR", marksObtained: 75, remarks: "Consistently completes agricultural diaries." },
        { id: "M-S02-EX02-ART", examId: "EX-02", studentId: "S-02", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Innovative fabric printing pattern." },

        // S-03 (Joy Kuria Kamau) - EX-01
        { id: "M-S03-EX01-MAT", examId: "EX-01", studentId: "S-03", subjectId: "SUB-MAT", marksObtained: 79, remarks: "Incredible quick problem solver." },
        { id: "M-S03-EX01-ENG", examId: "EX-01", studentId: "S-03", subjectId: "SUB-ENG", marksObtained: 83, remarks: "Exceptional grammar accuracy. Outstanding." },
        { id: "M-S03-EX01-KIS", examId: "EX-01", studentId: "S-03", subjectId: "SUB-KIS", marksObtained: 81, remarks: "A natural orator with fantastic Swahili speech." },
        { id: "M-S03-EX01-SCI", examId: "EX-01", studentId: "S-03", subjectId: "SUB-SCI", marksObtained: 78, remarks: "Curious nature, asks excellent science questions." },
        { id: "M-S03-EX01-SOC", examId: "EX-01", studentId: "S-03", subjectId: "SUB-SOC", marksObtained: 80, remarks: "Superb knowledge of historical figures." },
        { id: "M-S03-EX01-AGR", examId: "EX-01", studentId: "S-03", subjectId: "SUB-AGR", marksObtained: 84, remarks: "Very helpful in managing tools shelf." },
        { id: "M-S03-EX01-ART", examId: "EX-01", studentId: "S-03", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Extremely tidy work in calligraphy." },

        // S-03 (Joy Kuria Kamau) - EX-02
        { id: "M-S03-EX02-MAT", examId: "EX-02", studentId: "S-03", subjectId: "SUB-MAT", marksObtained: 83, remarks: "Excellent grade. Strong logical deductions." },
        { id: "M-S03-EX02-ENG", examId: "EX-02", studentId: "S-03", subjectId: "SUB-ENG", marksObtained: 88, remarks: "Absolute star. Superlative reading comprehension." },
        { id: "M-S03-EX02-KIS", examId: "EX-02", studentId: "S-03", subjectId: "SUB-KIS", marksObtained: 85, remarks: "Wonderful flow and rich vocabulary." },
        { id: "M-S03-EX02-SCI", examId: "EX-02", studentId: "S-03", subjectId: "SUB-SCI", marksObtained: 82, remarks: "Accurate drawing of biological specimens." },
        { id: "M-S03-EX02-SOC", examId: "EX-02", studentId: "S-03", subjectId: "SUB-SOC", marksObtained: 84, remarks: "Highly skilled in maps interpretation." },
        { id: "M-S03-EX02-AGR", examId: "EX-02", studentId: "S-03", subjectId: "SUB-AGR", marksObtained: 89, remarks: "Exceptional presentation on compost making." },
        { id: "M-S03-EX02-ART", examId: "EX-02", studentId: "S-03", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Marvelous origami modeling skill." }
      ];
      DongleScholarDatabase.save("exam_marks", fullMockMarks);
      return fullMockMarks;
    }
    return existing;
  });
  const [gradingScales, setGradingScales] = useState<GradeScale[]>(() => DongleScholarDatabase.get<GradeScale[]>("grading_scales"));
  const [feeCategories, setFeeCategories] = useState<FeeCategory[]>(() => DongleScholarDatabase.get<FeeCategory[]>("fee_categories"));
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>(() => DongleScholarDatabase.get<FeeStructure[]>("fee_structures"));
  const [feeBills, setFeeBills] = useState<StudentFeeBill[]>(() => DongleScholarDatabase.get<StudentFeeBill[]>("fee_bills"));
  const [feeReceipts, setFeeReceipts] = useState<FeeReceipt[]>(() => DongleScholarDatabase.get<FeeReceipt[]>("fee_receipts"));
  const [expenses, setExpenses] = useState<SchoolExpense[]>(() => DongleScholarDatabase.get<SchoolExpense[]>("expenses"));
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => DongleScholarDatabase.get<Announcement[]>("announcements"));
  const [dms, setDms] = useState<DirectMessage[]>(() => DongleScholarDatabase.get<DirectMessage[]>("dms"));
  const [books, setBooks] = useState<Book[]>(() => DongleScholarDatabase.get<Book[]>("books"));
  const [bookIssues, setBookIssues] = useState<BookIssue[]>(() => DongleScholarDatabase.get<BookIssue[]>("book_issues"));
  const [assets, setAssets] = useState<SchoolAsset[]>(() => DongleScholarDatabase.get<SchoolAsset[]>("assets"));
  const [vehicles, setVehicles] = useState<TransportVehicle[]>(() => DongleScholarDatabase.get<TransportVehicle[]>("vehicles"));
  const [routes, setRoutes] = useState<TransportRoute[]>(() => DongleScholarDatabase.get<TransportRoute[]>("routes"));
  const [studentTransport, setStudentTransport] = useState<StudentTransportAssignment[]>(() => DongleScholarDatabase.get<StudentTransportAssignment[]>("student_transport"));
  const [dorms, setDorms] = useState<Dormitory[]>(() => DongleScholarDatabase.get<Dormitory[]>("dorms"));
  const [beds, setBeds] = useState<DormBed[]>(() => DongleScholarDatabase.get<DormBed[]>("beds"));
  const [discipline, setDiscipline] = useState<DisciplineIncident[]>(() => DongleScholarDatabase.get<DisciplineIncident[]>("discipline"));
  const [clinic, setClinic] = useState<ClinicVisit[]>(() => DongleScholarDatabase.get<ClinicVisit[]>("clinic"));
  const [meals, setMeals] = useState<MealPlan[]>(() => {
    const existing = DongleScholarDatabase.get<MealPlan[]>("meals");
    if (!existing || existing.length === 0) return INITIAL_MEALS;
    const hasSat = existing.some((m) => m.dayOfWeek.toLowerCase() === "saturday");
    const hasSun = existing.some((m) => m.dayOfWeek.toLowerCase() === "sunday");
    if (!hasSat || !hasSun) {
      const updated = [...existing];
      if (!hasSat) {
        updated.push({ id: "MP-6", dayOfWeek: "Saturday", breakfast: "Tea & Fried Eggs with Pancakes", lunch: "Githeri Special & Avocado", dinner: "Ugali, Fried Fish & Greens" });
      }
      if (!hasSun) {
        updated.push({ id: "MP-7", dayOfWeek: "Sunday", breakfast: "Mandazi & Spiced Milk Tea", lunch: "Chicken Rice Pilau & Fresh Juice", dinner: "Chapati, Beef Stew & Cabbage" });
      }
      DongleScholarDatabase.save("meals", updated);
      return updated;
    }
    return existing;
  });
  const [mealSubs, setMealSubs] = useState<StudentMealSubscription[]>(() => DongleScholarDatabase.get<StudentMealSubscription[]>("meal_subs"));
  const [files, setFiles] = useState<SchoolFile[]>(() => DongleScholarDatabase.get<SchoolFile[]>("files"));
  const [auditLogs, setAuditLogs] = useState<SystemAuditLog[]>(() => DongleScholarDatabase.get<SystemAuditLog[]>("audit_logs"));
  const [assignments, setAssignments] = useState<Assignment[]>(() => DongleScholarDatabase.get<Assignment[]>("assignments"));
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(() => DongleScholarDatabase.get<AssignmentSubmission[]>("assignment_submissions"));
  const [events, setEvents] = useState<SchoolEvent[]>(() => DongleScholarDatabase.get<SchoolEvent[]>("events"));
  const [eventParticipants, setEventParticipants] = useState<EventParticipant[]>(() => DongleScholarDatabase.get<EventParticipant[]>("event_participants"));

  // 3. Application Portal States
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [simulatedRole, setSimulatedRole] = useState<UserRole>(UserRole.ADMIN);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>(() => {
    const perms = DongleScholarDatabase.get<Record<string, string[]>>("role_permissions") || {};
    const merged = { ...INITIAL_ROLE_PERMISSIONS, ...perms };

    // Ensure all default roles from INITIAL_ROLE_PERMISSIONS are present in merged for all modules
    Object.keys(INITIAL_ROLE_PERMISSIONS).forEach(modKey => {
      const defaultRoles = INITIAL_ROLE_PERMISSIONS[modKey] || [];
      const currentRoles = merged[modKey] || [];
      defaultRoles.forEach(r => {
        if (!currentRoles.includes(r)) {
          currentRoles.push(r);
        }
      });
      merged[modKey] = currentRoles;
    });

    if (merged && !merged.teachers && !merged.non_teaching_staff) {
      const basePerms = merged.staff || ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "System Auditor"];
      merged.teachers = [...basePerms];
      merged.non_teaching_staff = [...basePerms];
    }
    const restrictedForStudent = [
      "students", "parents", "teachers", "non_teaching_staff", "reception", "visitor_gate_book",
      "admissions", "auto_scheduler", "auto-scheduler", "finance_ledger", "procurement", "inventory",
      "reports", "administration", "settings"
    ];
    restrictedForStudent.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Student");
      }
    });
    const restrictedForParent = [
      "students", "parents", "teachers", "non_teaching_staff", "reception", "visitor_gate_book",
      "admissions", "timetabling", "auto_scheduler", "auto-scheduler", "finance_ledger", "procurement", "inventory",
      "reports", "administration", "settings"
    ];
    restrictedForParent.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Parent / Guardian");
      }
    });
    const restrictedForSecurity = [
      "reception", "admissions", "students", "parents", "teachers", "non_teaching_staff", "academics",
      "timetabling", "auto_scheduler", "auto-scheduler", "assignments", "attendance", "exams", "fees",
      "finance_ledger", "procurement", "library", "inventory", "transport", "hostel", "meals", "discipline",
      "health", "reports", "administration", "settings"
    ];
    restrictedForSecurity.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Security Guard");
      }
    });
    const restrictedForTeacher = ["teachers", "non_teaching_staff", "finance_ledger", "procurement", "inventory", "administration", "settings"];
    restrictedForTeacher.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Teacher" && r !== "Class Teacher");
      }
    });
    const restrictedForSchoolAdmin = ["administration"];
    restrictedForSchoolAdmin.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "School Admin");
      }
    });
    const nonAcademicRoles = [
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
    ];
    nonAcademicRoles.forEach(rName => {
      if (merged.exams) {
        merged.exams = merged.exams.filter((r: string) => r !== rName);
      }
      if (merged.academics) {
        merged.academics = merged.academics.filter((r: string) => r !== rName);
      }
      if (merged.reports) {
        merged.reports = merged.reports.filter((r: string) => r !== rName);
      }
    });
    return merged;
  });

  const [roleEditingControllers, setRoleEditingControllers] = useState<string[]>(() => {
    return DongleScholarDatabase.get<string[]>("role_editing_controllers") || ["Super Admin", "School Admin"];
  });
  const [lockSimulatedSwitcher, setLockSimulatedSwitcher] = useState<boolean>(() => {
    const val = DongleScholarDatabase.get<boolean>("lock_simulated_switcher");
    return val !== undefined ? val : false;
  });
  const [isSwitcherUnlocked, setIsSwitcherUnlocked] = useState<boolean>(false);

  // User Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return (localStorage.getItem("dongle_scholar_is_logged_in") === "true" || localStorage.getItem("myshule_is_logged_in") === "true");
  });

  // Offline Sync State
  const [isOffline, setIsOffline] = useState<boolean>(() => {
    const saved = (localStorage.getItem("dongle_scholar_offline_mode") || localStorage.getItem("myshule_offline_mode"));
    return saved === "true";
  });

  const [pendingSyncQueue, setPendingSyncQueue] = useState<Array<{
    id: string;
    key: string;
    module: string;
    action: string;
    details: string;
    timestamp: string;
  }>>(() => {
    try {
      const raw = (localStorage.getItem("dongle_scholar_pending_sync_queue") || localStorage.getItem("myshule_pending_sync_queue"));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);

  const [profileDropdownOpen, setProfileDropdownOpen] = useState<boolean>(false);
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState<boolean>(false);
  const [userProfileModalOpen, setUserProfileModalOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState<boolean>(false);
  const [execModeState, setExecModeState] = useState<{ activeMode: 'simulator' | 'live_vps'; status: string; details: string; latencyMs: number }>({
    activeMode: 'simulator',
    status: 'fallback',
    details: 'Evaluating Execution Mode...',
    latencyMs: 0
  });

  const refreshExecMode = () => {
    evaluateSystemExecutionMode().then((res) => {
      setExecModeState((prev) => {
        if (prev.activeMode !== res.activeMode) {
          DTSchoolManagementDatabase.logAction(
            "System Execution Mode Switch",
            "System Engine",
            `Automatic transition: Switched from [${prev.activeMode}] to [${res.activeMode}]. Status: ${res.details}`,
            "System"
          );
        }
        return res;
      });
    });
  };

  useEffect(() => {
    refreshExecMode();
    const timer = setInterval(() => {
      refreshExecMode();
    }, 15000);
    return () => clearInterval(timer);
  }, [isSupabaseModalOpen]);

  // Real-Time Multi-User Socket.io Subscription Effect
  useEffect(() => {
    joinRoleChannel(simulatedRole);

    const socket = getRealtimeSocket();

    const handleRealtimeMark = (data: any) => {
      console.log("⚡ Real-time Socket Event: Mark Changed", data);
    };

    const handleRealtimeFee = (data: any) => {
      console.log("⚡ Real-time Socket Event: Fee Payment Received", data);
    };

    const handleRealtimeAdmitted = (data: any) => {
      console.log("⚡ Real-time Socket Event: Student Admitted", data);
      if (data.newStudent) {
        setStudents(prev => {
          if (prev.some(s => s.id === data.newStudent.id)) return prev;
          return [data.newStudent, ...prev];
        });
      }
    };

    const handleRealtimeLibrary = (data: any) => {
      console.log("⚡ Real-time Socket Event: Library Catalog Updated", data);
    };

    const handleRealtimeVisitor = (data: any) => {
      console.log("⚡ Real-time Socket Event: Visitor Logged at Gate", data);
    };

    const handleRealtimeClinic = (data: any) => {
      console.log("⚡ Real-time Socket Event: Clinic Visit Logged", data);
    };

    const handleRealtimeInventory = (data: any) => {
      console.log("⚡ Real-time Socket Event: Inventory Requisition Updated", data);
    };

    const handleRealtimeTransport = (data: any) => {
      console.log("⚡ Real-time Socket Event: Transport Route Updated", data);
    };

    const handleRealtimeDorm = (data: any) => {
      console.log("⚡ Real-time Socket Event: Dormitory Roll Call Updated", data);
    };

    socket.on("realtime_mark_changed", handleRealtimeMark);
    socket.on("realtime_fee_received", handleRealtimeFee);
    socket.on("realtime_student_admitted", handleRealtimeAdmitted);
    socket.on("realtime_library_updated", handleRealtimeLibrary);
    socket.on("realtime_visitor_logged", handleRealtimeVisitor);
    socket.on("realtime_clinic_visit", handleRealtimeClinic);
    socket.on("realtime_inventory_updated", handleRealtimeInventory);
    socket.on("realtime_transport_updated", handleRealtimeTransport);
    socket.on("realtime_dorm_updated", handleRealtimeDorm);

    return () => {
      socket.off("realtime_mark_changed", handleRealtimeMark);
      socket.off("realtime_fee_received", handleRealtimeFee);
      socket.off("realtime_student_admitted", handleRealtimeAdmitted);
      socket.off("realtime_library_updated", handleRealtimeLibrary);
      socket.off("realtime_visitor_logged", handleRealtimeVisitor);
      socket.off("realtime_clinic_visit", handleRealtimeClinic);
      socket.off("realtime_inventory_updated", handleRealtimeInventory);
      socket.off("realtime_transport_updated", handleRealtimeTransport);
      socket.off("realtime_dorm_updated", handleRealtimeDorm);
    };
  }, [simulatedRole]);

  // Monitor hardware connection to switch status automatically
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      localStorage.setItem("dongle_scholar_offline_mode", "false");
    };

    const handleOffline = () => {
      setIsOffline(true);
      localStorage.setItem("dongle_scholar_offline_mode", "true");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSyncQueue = () => {
    if (pendingSyncQueue.length === 0) {
      setIsOffline(false);
      localStorage.setItem("dongle_scholar_offline_mode", "false");
      return;
    }

    setIsSyncing(true);
    setSyncProgress(10);

    // Simulate stepping progress bar
    const interval = setInterval(() => {
      setSyncProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 15;
      });
    }, 250);

    setTimeout(() => {
      clearInterval(interval);
      
      // Log consolidated summary and commit changes
      DongleScholarDatabase.logAction(
        "Ledger Sync Completed",
        `System Auto-Sync`,
        `Successfully uploaded & merged ${pendingSyncQueue.length} offline ledger modifications to DT School Management ERP.`,
        "Settings"
      );

      // Append individual logs for auditing visibility
      pendingSyncQueue.forEach(item => {
        DongleScholarDatabase.logAction(
          `Synced: ${item.action}`,
          `Portal ${simulatedRole}`,
          `Offline commit: ${item.details}`,
          item.module
        );
      });

      // Reset sync queues
      setPendingSyncQueue([]);
      localStorage.removeItem("dongle_scholar_pending_sync_queue"); localStorage.removeItem("myshule_pending_sync_queue");
      setIsSyncing(false);
      setSyncProgress(0);
      setIsOffline(false);
      localStorage.setItem("dongle_scholar_offline_mode", "false");

      // Reload audit logs to keep screens instantaneous
      setAuditLogs(DongleScholarDatabase.get<SystemAuditLog[]>("audit_logs"));

      alert(`✨ Offline Data Sync Successful!\n- Synchronized: ${pendingSyncQueue.length} record modifications.\n- Server Status: Connected & Online.`);
    }, 2000);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === "/") {
        if (
          document.activeElement?.tagName !== "INPUT" &&
          document.activeElement?.tagName !== "TEXTAREA"
        ) {
          e.preventDefault();
          setIsSearchOpen(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Enforce security boundaries on tab switches & role changes
  useEffect(() => {
    if (simulatedRole === UserRole.SUPER_ADMIN || (simulatedRole as string) === "👑 Principal Super Admin") {
      return;
    }
    const allowed = rolePermissions?.[activeTab] || [];
    if (allowed.length > 0 && !allowed.includes(simulatedRole)) {
      setActiveTab("dashboard");
    }
  }, [simulatedRole, activeTab, rolePermissions]);

  const getSimulatedUserDetails = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return { name: "Kevin Nyabuto", initials: "KN", title: "Principal Super Admin" };
      case UserRole.ADMIN:
        return { name: "Mr. Arthur Pendelton", initials: "AP", title: "School Admin" };
      case UserRole.PRINCIPAL:
        return { name: "M.K.BENJAMIN", initials: "MB", title: "Principal (Accounting & Admin)" };
      case UserRole.DEPUTY_PRINCIPAL:
        return { name: "Mrs. J. Kendi", initials: "JK", title: "Deputy Principal" };
      case UserRole.ACADEMIC_DEAN:
        return { name: "Mr. P. Njoroge", initials: "PN", title: "Academic Dean" };
      case UserRole.ACCOUNTANT:
        return { name: "SHARON BOWEN", initials: "SB", title: "Finance And Procurement" };
      case UserRole.TEACHER:
        return { name: "Mr. J. Kiprop", initials: "JK", title: "Teacher" };
      case UserRole.CLASS_TEACHER:
        return { name: "Mrs. L. Atieno", initials: "LA", title: "Class Teacher" };
      case UserRole.PARENT:
        return { name: "Mr. K. Kamau", initials: "KK", title: "Parent" };
      case UserRole.STUDENT:
        return { name: "Kelvin Kuria Kamau", initials: "KK", title: "Student" };
      case UserRole.LIBRARIAN:
        return { name: "Miss A. Mwangi", initials: "AM", title: "Librarian" };
      case UserRole.INVENTORY_OFFICER:
        return { name: "Mr. O. Omondi", initials: "OO", title: "Store Manager" };
      case UserRole.TRANSPORT_MANAGER:
        return { name: "Mr. D. Mutua", initials: "DM", title: "Transport Manager" };
      case UserRole.HOSTEL_WARDEN:
        return { name: "Mr. J. West", initials: "JW", title: "Hostel Warden" };
      case UserRole.NURSE:
        return { name: "Sister Grace", initials: "SG", title: "Clinic Nurse" };
      case UserRole.RECEPTIONIST:
        return { name: "Miss C. Gakii", initials: "CG", title: "Receptionist" };
      case UserRole.SECURITY_GUARD:
        return { name: "Officer Juma", initials: "OJ", title: "Security Guard" };
      case UserRole.SYSTEM_AUDITOR:
        return { name: "Auditor Smith", initials: "AS", title: "System Auditor" };
      default:
        return { name: "M.K.BENJAMIN", initials: "MB", title: String(role) };
    }
  };

  // Helper log callback
  const handleLogActionAndAudit = (action: string, details: string) => {
    DongleScholarDatabase.logAction(action, `Portal ${simulatedRole}`, details, activeTab);
    // Reload audit logs to keep display instantaneous
    setAuditLogs(DongleScholarDatabase.get<SystemAuditLog[]>("audit_logs"));

    if (isOffline) {
      const pendingItem = {
        id: "PENDING-" + Math.floor(Math.random() * 1000000),
        key: "action_log",
        module: activeTab,
        action: action,
        details: details,
        timestamp: new Date().toLocaleTimeString(),
      };
      setPendingSyncQueue(prev => {
        const exists = prev.some(item => item.action === action && item.details === details);
        if (exists) return prev;
        const updated = [...prev, pendingItem];
        localStorage.setItem("dongle_scholar_pending_sync_queue", JSON.stringify(updated));
        return updated;
      });
    }
  };

  // 4. Persistence Mutators (Updates component state AND triggers sync save with local drawer db)
  const syncStateAndLog = <T,>(key: string, data: T, stateSetter: React.Dispatch<React.SetStateAction<T>>) => {
    DongleScholarDatabase.save(key, data);
    stateSetter(data);

    if (isOffline) {
      const getHumanLabelForKey = (k: string): string => {
        const mapping: Record<string, string> = {
          students: "Student Directory",
          parents: "Parent Records",
          staff: "Staff Registry",
          applicants: "Admissions Pipeline",
          classes: "Classes & Streams",
          subjects: "Curriculum Subjects",
          exams: "Examinations Setup",
          exam_marks: "Student Scores Portfolio",
          fee_bills: "Fee Invoices",
          fee_receipts: "M-Pesa Receipts",
          expenses: "Operational Expenses",
          procurement_requisitions: "Procurement Requisitions",
          assignments: "Assignments",
          events: "School Events",
          timetable_entries: "Timetable Entries",
          substitute_lessons: "Substitute Lessons",
          teacher_workload: "Teacher Workloads",
          role_permissions: "Security Access Matrix",
          profile: "Workspace Profile",
          registered_schools: "Registered Schools Directory"
        };
        return mapping[k] || k.replace(/_/g, ' ');
      };

      const humanLabel = getHumanLabelForKey(key);
      const pendingItem = {
        id: "PENDING-" + Math.floor(Math.random() * 1000000),
        key: key,
        module: activeTab,
        action: `Update ${humanLabel}`,
        details: `Saved local state updates for ${key}`,
        timestamp: new Date().toLocaleTimeString(),
      };

      setPendingSyncQueue(prev => {
        const exists = prev.some(item => item.key === key && item.module === activeTab);
        if (exists) return prev;
        const updated = [...prev, pendingItem];
        localStorage.setItem("dongle_scholar_pending_sync_queue", JSON.stringify(updated));
        return updated;
      });
    }
  };

  const handleUpdateProfile = (newProfile: SchoolProfile) => {
    syncStateAndLog("profile", newProfile, setProfile);
  };

  // Breadcrumb segment text resolver
  const getBreadcrumbLocation = () => {
    switch (activeTab) {
      case "dashboard": return "Consolidated Terminal Overview";
      case "timetabling": return "Timetable Grid";
      case "academics": return "Curriculum structure settings";
      case "teachers": return "Teaching Faculty Personnel";
      case "non_teaching_staff": return "Non-Teaching Support Staff";
      case "parents": return "Parents Directory";
      default: {
        const cleanTab = activeTab.replace(/_/g, " ");
        const capitalized = cleanTab.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        return `${capitalized} records cabinet`;
      }
    }
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case "dashboard": return "School Overview";
      case "students": return "Students Directory";
      case "parents": return "Parents directory";
      case "teachers": return "Teachers & Academics HR";
      case "non_teaching_staff": return "Support & Non-Teaching HR";
      case "timetabling": return "Academic Calendar";
      case "attendance": return "Attendance Monitoring";
      case "exams": return "Exams & Results";
      case "classes": return "Class Streams Layout";
      case "fees": return "Collected Fees Ledger";
      case "finance_ledger": return "Fees & Finance";
      case "procurement": return "Procurement & Supply Chain";
      case "expenses": return "Budget & Expenses";
      case "events": return "School Events Calendar";
      case "settings": return "System Settings";
      default: {
        const cleanTab = activeTab.replace(/_/g, " ");
        return cleanTab.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
  };

  // Helper to parse key-value pairs from URL hash
  const parseHashParams = (hash: string) => {
    const queryIndex = hash.indexOf("?");
    if (queryIndex === -1) return {};
    const queryStr = hash.slice(queryIndex + 1);
    const params: Record<string, string> = {};
    queryStr.split("&").forEach((pair) => {
      const [key, val] = pair.split("=");
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(val || "");
    });
    return params;
  };

  // State to track hash route
  const [currentHash, setCurrentHash] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash);
    };
    const handleStorageChange = (e: StorageEvent) => {
      // Reload states from database if updated elsewhere (like in a child tab)
      if (e.key === "dongle_scholar_exam_marks" || e.key === "dongle_scholar_audit_logs" || e.key === "myshule_exam_marks" || e.key === "myshule_audit_logs") {
        setExamMarks(DongleScholarDatabase.get<ExamMark[]>("exam_marks"));
        setAuditLogs(DongleScholarDatabase.get<SystemAuditLog[]>("audit_logs"));
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  if (currentHash.startsWith("#/report-card")) {
    const params = parseHashParams(currentHash);
    const rcProfile = DongleScholarDatabase.get<any>("profile") || {};
    const rcBrand = getSchoolBrandOptions(rcProfile);
    return (
      <>
        <style>{`
          :root {
            --active-font-sans: ${rcBrand.fontFamilySans};
            --active-font-display: ${rcBrand.fontFamilyDisplay};
          }
          body, html, .font-sans {
            font-family: var(--active-font-sans), sans-serif !important;
          }
          h1, h2, h3, h4, h5, h6, .font-display {
            font-family: var(--active-font-display), sans-serif !important;
          }
        `}</style>
        <ReportCardStandalonePage
          studentId={params.studentId || ""}
          examId={params.examId || ""}
        />
      </>
    );
  }

  if (currentHash.startsWith("#/marks-audit")) {
    const params = parseHashParams(currentHash);
    const auditProfile = DongleScholarDatabase.get<any>("profile") || {};
    const auditBrand = getSchoolBrandOptions(auditProfile);
    return (
      <>
        <style>{`
          :root {
            --active-font-sans: ${auditBrand.fontFamilySans};
            --active-font-display: ${auditBrand.fontFamilyDisplay};
          }
          body, html, .font-sans {
            font-family: var(--active-font-sans), sans-serif !important;
          }
          h1, h2, h3, h4, h5, h6, .font-display {
            font-family: var(--active-font-display), sans-serif !important;
          }
        `}</style>
        <MarksAuditStandalonePage
          studentId={params.studentId || ""}
          examId={params.examId || ""}
        />
      </>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoginView
        profile={profile}
        students={students}
        staff={staff}
        parents={parents}
        onLogin={(schoolId, role, userEmail, userName) => {
          setSimulatedRole(role);
          localStorage.setItem("dongle_scholar_is_logged_in", "true");
          setIsLoggedIn(true);
          
          if (role !== UserRole.SUPER_ADMIN && role !== UserRole.ADMIN) {
            setActiveTab("dashboard");
          }
          
          DongleScholarDatabase.logAction("User Signed In", role, `Successfully logged into school workspace as ${userName || userEmail || role}`, "Authentication");
        }}
      />
    );
  }

  const brandOptions = getSchoolBrandOptions(profile);

  return (
    <div className="flex bg-slate-50 text-slate-800 min-h-screen overflow-hidden font-sans">
      <style>{`
        :root {
          --active-font-sans: ${brandOptions.fontFamilySans};
          --active-font-display: ${brandOptions.fontFamilyDisplay};
        }
        body, html, .font-sans {
          font-family: var(--active-font-sans), sans-serif !important;
        }
        h1, h2, h3, h4, h5, h6, .font-display {
          font-family: var(--active-font-display), sans-serif !important;
        }
      `}</style>
      
      {/* 22-Module collapsable Left Sidebar */}
      <Sidebar
        currentTab={activeTab}
        onTabChange={(tabId) => {
          setActiveTab(tabId);
          handleLogActionAndAudit("Navigation Change", `Navigated into module: [${tabId}]`);
        }}
        role={simulatedRole}
        rolePermissions={rolePermissions}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        schoolName={profile.name}
        onLogout={() => {
          localStorage.removeItem("dongle_scholar_is_logged_in"); localStorage.removeItem("myshule_is_logged_in");
          setIsLoggedIn(false);
          setProfileDropdownOpen(false);
          handleLogActionAndAudit("Session Logged Out", "User signed out via sidebar bottom action");
        }}
      />

      {/* Main Panel space */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top Navbar matching Dongle Analytics design exactly */}
        <header id="top-navbar" className="py-4 border-b border-slate-200 bg-white px-6 md:px-8 flex flex-col md:flex-row md:items-center justify-between shrink-0 shadow-2xs font-sans gap-4">
          
          {/* Left part: Date-subtitle and dynamic title in Serif */}
          <div className="flex items-center gap-3">
            {/* Hamburger menu button for mobile screens */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-50 text-slate-600 rounded-xl transition-all border border-slate-200/65 shadow-3xs cursor-pointer shrink-0"
              aria-label="Open sidebar menu"
            >
              <Menu className="w-5 h-5 text-slate-700" />
            </button>

            <div className="flex flex-col">
              <span className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight font-serif">
                {getHeaderTitle()}
              </span>
            </div>
          </div>

          {/* Right part: Search, pill status, bell, plus and profile block matching photo */}
          <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
            {/* Date-subtitle straight above the online status and search bar */}
            <span className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase tracking-widest block font-sans select-none mb-0.5 md:mr-1">
              Wednesday, April 8, 2026 • Term 1 • Week 14 of 20
            </span>
            <div className="flex flex-wrap items-center gap-3 lg:gap-4">

            {/* Search Trigger Button (Non-expanding, responsive click popup trigger) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 w-24 sm:w-32 md:w-36 shadow-3xs transition-all text-slate-400 text-left cursor-pointer outline-none shrink-0"
              title="Search school modules (⌘K)"
            >
              <Search className="w-3.5 h-3.5 mr-1.5 shrink-0 text-slate-400" />
              <span className="text-xs text-slate-400 select-none truncate">Search...</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 ml-auto text-[9px] font-extrabold text-slate-400 bg-slate-200/50 px-1 rounded border border-slate-200 select-none font-mono">
                ⌘K
              </kbd>
            </button>

            {/* Single School Workspace Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-bold text-xs select-none shadow-3xs">
              <Building className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="max-w-[120px] sm:max-w-[160px] truncate">{profile.name}</span>
            </div>



            {/* Quick Action Notification & User Profile buttons matching layout */}
            <div className="flex items-center gap-2">
              
              {/* Notification icon matching badge */}
              {(() => {
                const currentRoleNotifs = getRoleNotifications(simulatedRole, dms);
                const unreadNotifCount = currentRoleNotifs.filter(n => !readNotificationIds.includes(n.id)).length;

                return (
                  <div className="relative">
                    <button 
                      type="button" 
                      title={`Notifications (${unreadNotifCount} unread)`}
                      className="relative p-2 hover:bg-slate-50 text-slate-600 rounded-xl cursor-pointer transition-all border border-slate-200/65 shadow-3xs flex items-center justify-center"
                      onClick={() => {
                        setNotificationsOpen(!notificationsOpen);
                        if (!notificationsOpen) {
                          handleLogActionAndAudit("Notifications Checked", `Opened notifications popover for role ${simulatedRole}`);
                        }
                      }}
                    >
                      <Bell className="w-4 h-4 text-slate-700" />
                      {unreadNotifCount > 0 ? (
                        <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black min-w-4 h-4 px-1 rounded-full flex items-center justify-center border-2 border-white shadow-2xs font-mono">
                          {unreadNotifCount}
                        </span>
                      ) : (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-slate-300 rounded-full border border-white"></span>
                      )}
                    </button>

                    <NotificationPopover
                      isOpen={notificationsOpen}
                      onClose={() => setNotificationsOpen(false)}
                      simulatedRole={simulatedRole}
                      onNavigate={(tabId) => setActiveTab(tabId)}
                      handleLogActionAndAudit={handleLogActionAndAudit}
                      readNotificationIds={readNotificationIds}
                      onMarkAsRead={(id) => {
                        if (!readNotificationIds.includes(id)) {
                          setReadNotificationIds(prev => [...prev, id]);
                        }
                      }}
                      onMarkAllAsRead={(ids) => {
                        setReadNotificationIds(prev => Array.from(new Set([...prev, ...ids])));
                      }}
                      dms={dms}
                    />
                  </div>
                );
              })()}

              {/* Plus calendar icon button */}
              <button 
                type="button" 
                title="Add simulated entry / Quick action module"
                className="p-2 hover:bg-slate-50 text-slate-600 rounded-xl cursor-pointer transition-all border border-slate-200/65 shadow-3xs"
                onClick={() => {
                  if (activeTab === "timetabling") {
                    const evt = new CustomEvent("open-add-timetable");
                    window.dispatchEvent(evt);
                  } else {
                    setActiveTab("events");
                  }
                }}
              >
                <Plus className="w-4 h-4 text-slate-700" />
              </button>
            </div>

            {/* Profile & simulation dropdown matcher */}
            {(() => {
              const { name: currentSimName, initials: currentSimInitials, title: currentSimTitle } = getSimulatedUserDetails(simulatedRole);
              const getRoleTheme = (role: UserRole | string) => {
                switch (role) {
                  case UserRole.NURSE:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-emerald-500" };
                  case UserRole.TRANSPORT_MANAGER:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-emerald-500" };
                  case UserRole.SUPER_ADMIN:
                    return { textColor: "text-slate-800", borderFocus: "focus:border-slate-800" };
                  case UserRole.ADMIN:
                  case UserRole.PRINCIPAL:
                  case UserRole.DEPUTY_PRINCIPAL:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-700" };
                  case UserRole.ACCOUNTANT:
                    return { textColor: "text-emerald-700", borderFocus: "focus:border-emerald-500" };
                  case UserRole.LIBRARIAN:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-700" };
                  case UserRole.INVENTORY_OFFICER:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-700" };
                  case UserRole.HOSTEL_WARDEN:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-700" };
                  case UserRole.RECEPTIONIST:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-700" };
                  case UserRole.SECURITY_GUARD:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-500" };
                  case UserRole.SYSTEM_AUDITOR:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-500" };
                  case UserRole.TEACHER:
                  case UserRole.CLASS_TEACHER:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-500" };
                  case UserRole.ACADEMIC_DEAN:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-500" };
                  case UserRole.PARENT:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-slate-500" };
                  case UserRole.STUDENT:
                    return { textColor: "text-emerald-700", borderFocus: "focus:border-emerald-500" };
                  default:
                    return { textColor: "text-emerald-700", borderFocus: "focus:border-emerald-500" };
                }
              };
              const roleTheme = getRoleTheme(simulatedRole);

              return (
                <div className="relative flex items-center gap-2 pl-3 border-l border-slate-200 select-none">
                  
                  {/* Avatar + Profile Text Button - Opens User Profile Dossier Modal */}
                  <button
                    type="button"
                    onClick={() => {
                      setUserProfileModalOpen(true);
                      handleLogActionAndAudit("Profile View", "Opened user profile modal from top navigation bar");
                    }}
                    title="View Profile Dossier"
                    className="flex items-center gap-2 text-left focus:outline-none hover:opacity-85 cursor-pointer transition-opacity group/user"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-800 text-white overflow-hidden shadow-sm shrink-0 border border-slate-200 group-hover/user:ring-2 group-hover/user:ring-slate-300 transition-all">
                      <img
                        src={getProfilePhotoUrl(currentSimName, undefined, simulatedRole)}
                        alt={currentSimName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-xs font-sans shrink-0 block">
                      <div className="font-bold text-slate-800 leading-none">{currentSimName}</div>
                      <span className={`text-[10px] ${roleTheme.textColor} font-bold block mt-1 flex items-center gap-1`}>
                        <RoleIcon role={simulatedRole} className="w-3 h-3 text-slate-700" />
                        <span>{currentSimTitle}</span>
                      </span>
                    </div>
                  </button>

                  {/* Chevron Toggle Button - Opens Role Switcher & Account Dropdown */}
                  <button
                    type="button"
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    title="Toggle Account Role Switcher Menu"
                    className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <ChevronDown className={`w-4 h-4 transition-transform ${profileDropdownOpen ? "rotate-180" : ""}`} />
                  </button>

                  {/* Interactive dropdown list to display account login switcher inside profile dropdown! */}
                  <div className={`absolute right-0 top-11 bg-white border border-slate-200 rounded-xl p-2.5 shadow-lg w-56 z-50 ${profileDropdownOpen ? "block" : "hidden"}`}>
                    <div className="pb-1.5 border-b border-slate-100 mb-2">
                      <span className={`text-[9px] font-bold ${roleTheme.textColor} uppercase tracking-widest block`}>🔐 Account Role Switcher</span>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Switch active role perspective to view role-specific portals & college administrative actions.</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Active Role Account:</span>
                      {(() => {
                        const isAuthorizedToEditRoles = roleEditingControllers.includes(simulatedRole);
                        const isLocked = lockSimulatedSwitcher && !isAuthorizedToEditRoles && !isSwitcherUnlocked;
                        
                        return (
                          <>
                            <select
                              id="role-simulator-select"
                              aria-label="Select Active User Account"
                              value={simulatedRole}
                              disabled={isLocked}
                              onChange={(e) => {
                                const targetRole = e.target.value as UserRole;
                                setSimulatedRole(targetRole);
                                handleLogActionAndAudit("User Role Switched", `Active session role updated: ${targetRole}`);
                                
                                if (targetRole !== UserRole.SUPER_ADMIN) {
                                  const allowedRoles = rolePermissions?.[activeTab] || [];
                                  if (allowedRoles.length > 0 && !allowedRoles.includes(targetRole)) {
                                    setActiveTab("dashboard");
                                  }
                                }
                              }}
                              className={`w-full bg-slate-50 border border-slate-200 p-1.5 text-xs rounded-lg outline-none ${roleTheme.borderFocus} font-bold text-slate-800 cursor-pointer shadow-3xs mt-1 disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              <option value={UserRole.SUPER_ADMIN}>Principal Super Admin</option>
                              <option value={UserRole.ADMIN}>School Admin</option>
                              <option value={UserRole.PRINCIPAL}>Principal / Director</option>
                              <option value={UserRole.DEPUTY_PRINCIPAL}>Deputy Principal</option>
                              <option value={UserRole.ACADEMIC_DEAN}>Academic Dean</option>
                              <option value={UserRole.ACCOUNTANT}>Accountant / Bursar</option>
                              <option value={UserRole.TEACHER}>Teacher</option>
                              <option value={UserRole.CLASS_TEACHER}>Class Teacher</option>
                              <option value={UserRole.PARENT}>Parent / Guardian</option>
                              <option value={UserRole.STUDENT}>Student</option>
                              <option value={UserRole.LIBRARIAN}>Librarian</option>
                              <option value={UserRole.INVENTORY_OFFICER}>Store Manager</option>
                              <option value={UserRole.TRANSPORT_MANAGER}>Transport Manager</option>
                              <option value={UserRole.HOSTEL_WARDEN}>Hostel Warden</option>
                              <option value={UserRole.NURSE}>Clinic Nurse</option>
                              <option value={UserRole.RECEPTIONIST}>Receptionist</option>
                              <option value={UserRole.SECURITY_GUARD}>Security Guard</option>
                              <option value={UserRole.SYSTEM_AUDITOR}>System Auditor</option>
                            </select>

                            {isLocked && (
                              <div className="mt-2 p-2 bg-rose-50 border border-rose-100 rounded-lg text-[10px] text-rose-700 font-sans">
                                <div className="font-bold flex items-center gap-1 mb-1">
                                  <LockIcon className="w-3 h-3 text-rose-600" />
                                  <span>Governor Mode Locked</span>
                                </div>
                                <p className="mb-1.5 font-medium leading-tight">Role switcher is restricted. Enter access PIN to unlock:</p>
                                <input
                                  type="password"
                                  placeholder="Access PIN (1234)"
                                  className="w-full bg-white border border-rose-200 rounded px-1.5 py-1 text-[10px] outline-none text-slate-800 font-mono font-bold"
                                  onChange={(e) => {
                                    if (e.target.value === "1234") {
                                      setIsSwitcherUnlocked(true);
                                      handleLogActionAndAudit("Switcher Unlocked", "Role switcher unlocked via access PIN");
                                    }
                                  }}
                                />
                              </div>
                            )}
                            {lockSimulatedSwitcher && (isAuthorizedToEditRoles || isSwitcherUnlocked) && (
                              <div className="mt-1.5 text-[9px] font-semibold text-emerald-600 flex items-center justify-between gap-1">
                                <span>🔓 Switcher Unlocked</span>
                                {isSwitcherUnlocked && (
                                  <button 
                                    onClick={() => setIsSwitcherUnlocked(false)}
                                    className="text-[8px] underline text-rose-600 hover:text-rose-800 font-bold"
                                  >
                                    Relock
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    
                    <div className="pt-2 border-t border-slate-100 mt-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem("dongle_scholar_is_logged_in"); localStorage.removeItem("myshule_is_logged_in");
                          setIsLoggedIn(false);
                          setProfileDropdownOpen(false);
                          handleLogActionAndAudit("Session Logged Out", "User signed out of the active school session");
                        }}
                        className="w-full text-left text-xs text-rose-600 hover:text-rose-800 font-bold py-1.5 px-2 hover:bg-rose-50 rounded-lg flex items-center gap-2 transition-all cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out / Lock Session</span>
                      </button>
                    </div>
                  </div>

                </div>
              );
            })()}

          </div>

        </div>
      </header>

        {/* Content canvas with desktop-first fluid alignment */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">
          <div className="w-full max-w-7xl mx-auto space-y-6">

            {/* Connection Warning Banner */}
            {isOffline && (
              <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 shadow-3xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in border border-amber-100">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-amber-100 rounded-lg shrink-0 text-amber-700 mt-0.5 sm:mt-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-amber-900 font-sans">Operating in Local Database Mode</h4>
                    <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed font-sans">
                      All your entries, admissions, marks audits, and actions are saved directly to your database (DT School Management Database). 
                      {pendingSyncQueue.length > 0 
                        ? ` You have ${pendingSyncQueue.length} pending modification${pendingSyncQueue.length > 1 ? "s" : ""} queueing for synchronization.` 
                        : " Ready to log new transactions."}
                    </p>
                  </div>
                </div>
                {pendingSyncQueue.length > 0 && (
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleSyncQueue}
                    className="py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 shadow-sm"
                  >
                    {isSyncing ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Syncing {syncProgress}%...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3 h-3" />
                        <span>Sync Ledger ({pendingSyncQueue.length})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* 1. Dashboard View */}
            <ErrorBoundary onReset={() => setActiveTab("dashboard")}>
            {activeTab === "dashboard" && (
              <DashboardView
                students={students}
                staff={staff}
                bills={feeBills}
                feeReceipts={feeReceipts}
                attendance={studentAttendance}
                announcements={announcements}
                substitutes={substitutes}
                onNavigate={(destinationId) => {
                  if (simulatedRole === UserRole.SUPER_ADMIN || (simulatedRole as string) === "👑 Principal Super Admin") {
                    setActiveTab(destinationId);
                    return;
                  }
                  const allowedRoles = rolePermissions?.[destinationId] || [];
                  if (allowedRoles.length > 0 && !allowedRoles.includes(simulatedRole)) {
                    alert(`Access Restricted: The '${simulatedRole}' role does not have security permissions to access the '${destinationId.replace(/_/g, " ")}' module.`);
                    return;
                  }
                  setActiveTab(destinationId);
                }}
                onUpdateFeeBills={(v) => syncStateAndLog("fee_bills", v, setFeeBills)}
                onUpdateFeeReceipts={(v) => syncStateAndLog("fee_receipts", v, setFeeReceipts)}
                role={simulatedRole}
              />
            )}

            {/* 2. Highlight Timetabling subsystem & Auto-Scheduler */}
            {(activeTab === "timetabling" || activeTab === "auto_scheduler" || activeTab === "auto-scheduler") && (
              <TimetablingView
                role={simulatedRole}
                periods={periods}
                days={days}
                entries={entries}
                staff={staff}
                subjects={subjects}
                rooms={rooms}
                classes={classes}
                streams={streams}
                workloads={workloads}
                requirements={requirements}
                substitutes={substitutes}
                autoRunSchedulerOnMount={activeTab === "auto_scheduler" || activeTab === "auto-scheduler"}
                onSaveEntries={(v) => syncStateAndLog("timetable_entries", v, setEntries)}
                onSaveSubstitutes={(v) => syncStateAndLog("substitute_lessons", v, setSubstitutes)}
                onSaveWorkloads={(v) => syncStateAndLog("teacher_workload", v, setWorkloads)}
                logAction={(action, details) => handleLogActionAndAudit(action, details)}
              />
            )}

            {/* 3. Aggregated Views for remaining 20 modules */}
            {activeTab !== "dashboard" && activeTab !== "timetabling" && activeTab !== "auto_scheduler" && activeTab !== "auto-scheduler" && (
              <ModuleViewsController
                currentTab={activeTab}
                onSwitchTab={(tabId) => setActiveTab(tabId)}
                applicants={applicants}
                students={students}
                parents={parents}
                staff={staff}
                years={years}
                terms={terms}
                classes={classes}
                streams={streams}
                subjects={subjects}
                teacherSubjects={teacherSubjects}
                rooms={rooms}
                staffAttendance={staffAttendance}
                studentAttendance={studentAttendance}
                exams={exams}
                examMarks={examMarks}
                gradingScales={gradingScales}
                feeCategories={feeCategories}
                feeStructures={feeStructures}
                feeBills={feeBills}
                feeReceipts={feeReceipts}
                expenses={expenses}
                announcements={announcements}
                dms={dms}
                books={books}
                bookIssues={bookIssues}
                assets={assets}
                vehicles={vehicles}
                routes={routes}
                studentTransport={studentTransport}
                dorms={dorms}
                beds={beds}
                discipline={discipline}
                clinic={clinic}
                meals={meals}
                mealSubs={mealSubs}
                files={files}
                auditLogs={auditLogs}
                profile={profile}
                assignments={assignments}
                submissions={submissions}
                events={events}
                eventParticipants={eventParticipants}

                // Callbacks
                onUpdateApplicants={(v) => syncStateAndLog("applicants", v, setApplicants)}
                onUpdateStudents={(v) => syncStateAndLog("students", v, setStudents)}
                onUpdateParents={(v) => syncStateAndLog("parents", v, setParents)}
                onUpdateStaff={(v) => syncStateAndLog("staff", v, setStaff)}
                onUpdateClasses={(v) => syncStateAndLog("classes", v, setClasses)}
                onUpdateStreams={(v) => syncStateAndLog("streams", v, setStreams)}
                onUpdateSubjects={(v) => syncStateAndLog("subjects", v, setSubjects)}
                onUpdateTeacherSubjects={(v) => syncStateAndLog("teacher_subjects", v, setTeacherSubjects)}
                onUpdateStaffAttendance={(v) => syncStateAndLog("staff_attendance", v, setStaffAttendance)}
                onUpdateStudentAttendance={(v) => syncStateAndLog("student_attendance", v, setStudentAttendance)}
                onUpdateExams={(v) => syncStateAndLog("exams", v, setExams)}
                onUpdateExamMarks={(v) => syncStateAndLog("exam_marks", v, setExamMarks)}
                onUpdateFeeBills={(v) => syncStateAndLog("fee_bills", v, setFeeBills)}
                onUpdateFeeReceipts={(v) => syncStateAndLog("fee_receipts", v, setFeeReceipts)}
                onUpdateExpenses={(v) => syncStateAndLog("expenses", v, setExpenses)}
                onUpdateAnnouncements={(v) => syncStateAndLog("announcements", v, setAnnouncements)}
                onUpdateDms={(v) => syncStateAndLog("dms", v, setDms)}
                onUpdateBooks={(v) => syncStateAndLog("books", v, setBooks)}
                onUpdateBookIssues={(v) => syncStateAndLog("book_issues", v, setBookIssues)}
                onUpdateAssets={(v) => syncStateAndLog("assets", v, setAssets)}
                onUpdateVehicles={(v) => syncStateAndLog("vehicles", v, setVehicles)}
                onUpdateRoutes={(v) => syncStateAndLog("routes", v, setRoutes)}
                onUpdateStudentTransport={(v) => syncStateAndLog("student_transport", v, setStudentTransport)}
                onUpdateDorms={(v) => syncStateAndLog("dorms", v, setDorms)}
                onUpdateBeds={(v) => syncStateAndLog("beds", v, setBeds)}
                onUpdateDiscipline={(v) => syncStateAndLog("discipline", v, setDiscipline)}
                onUpdateClinic={(v) => syncStateAndLog("clinic", v, setClinic)}
                onUpdateMeals={(v) => syncStateAndLog("meals", v, setMeals)}
                onUpdateMealSubs={(v) => syncStateAndLog("meal_subs", v, setMealSubs)}
                onUpdateFiles={(v) => syncStateAndLog("files", v, setFiles)}
                onUpdateProfile={(v) => handleUpdateProfile(v)}
                onUpdateAssignments={(v) => syncStateAndLog("assignments", v, setAssignments)}
                onUpdateSubmissions={(v) => syncStateAndLog("assignment_submissions", v, setSubmissions)}
                onUpdateEvents={(v) => syncStateAndLog("events", v, setEvents)}
                onUpdateEventParticipants={(v) => syncStateAndLog("event_participants", v, setEventParticipants)}
                logAction={(action, details) => handleLogActionAndAudit(action, details)}
                rolePermissions={rolePermissions}
                role={simulatedRole}
                onUpdateRolePermissions={(v) => syncStateAndLog("role_permissions", v, setRolePermissions)}
                roleEditingControllers={roleEditingControllers}
                onUpdateRoleEditingControllers={(v) => syncStateAndLog("role_editing_controllers", v, setRoleEditingControllers)}
                lockSimulatedSwitcher={lockSimulatedSwitcher}
                onUpdateLockSimulatedSwitcher={(v) => syncStateAndLog("lock_simulated_switcher", v, setLockSimulatedSwitcher)}
                onSwitchRole={(r) => setSimulatedRole(r)}
                onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
              />
            )}
            </ErrorBoundary>

            {/* 22-Module Command Palette & Search Popup Modal */}
            {isSearchOpen && (
              <SearchPopupModal
                onClose={() => setIsSearchOpen(false)}
                onNavigate={(tabId) => {
                  setActiveTab(tabId);
                  setIsSearchOpen(false);
                  handleLogActionAndAudit("Search Navigation", `Navigated to module [${tabId}] via search portal`);
                }}
                currentRole={simulatedRole}
                students={students}
                staff={staff}
                parents={parents}
                classes={classes}
                streams={streams}
              />
            )}

            {/* User Profile Modal */}
            <UserProfileModal
              isOpen={userProfileModalOpen}
              onClose={() => setUserProfileModalOpen(false)}
              role={simulatedRole}
              schoolName={profile.name}
              staffMembers={staff}
              studentsList={students}
              auditLogs={auditLogs}
            />

            {/* Supabase & Execution Mode VPS Production Modal */}
            <SupabaseConnectModal
              isOpen={isSupabaseModalOpen}
              onClose={() => {
                setIsSupabaseModalOpen(false);
                refreshExecMode();
              }}
              onModeChange={refreshExecMode}
            />

          </div>
        </main>
      </div>
    </div>
  );
}

interface SearchPopupProps {
  onClose: () => void;
  onNavigate: (tabId: string) => void;
  currentRole: string;
  students: Student[];
  staff: Staff[];
  parents: Parent[];
  classes: SchoolClass[];
  streams: ClassStream[];
}

interface SearchResultItem {
  id: string;
  type: "Student" | "Staff" | "Parent";
  name: string;
  subtext: string;
  avatarInitials: string;
  raw: any;
}

const getCategoryColor = (category: string) => {
  switch (category) {
    case "Student": return "bg-emerald-50 text-emerald-700 border border-emerald-100";
    case "Staff": return "bg-blue-50 text-blue-700 border border-blue-100";
    case "Parent": return "bg-rose-50 text-rose-700 border border-rose-100";
    default: return "bg-slate-50 text-slate-700 border border-slate-200";
  }
};

function SearchPopupModal({
  onClose,
  onNavigate,
  currentRole,
  students,
  staff,
  parents,
  classes,
  streams
}: SearchPopupProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedProfile, setSelectedProfile] = useState<SearchResultItem | null>(null);

  // Map students to unified search results
  const studentResults: SearchResultItem[] = students.map(st => {
    const cls = classes.find(c => c.id === st.classId);
    const stream = streams.find(s => s.id === st.streamId);
    const classStr = cls ? `${cls.name}${stream ? ` ${stream.name}` : ""}` : "Unassigned Class";
    return {
      id: st.id,
      type: "Student",
      name: st.fullName,
      subtext: `Adm No: ${st.admissionNo} • ${classStr} • Status: ${st.status}`,
      avatarInitials: st.fullName.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase(),
      raw: st
    };
  });

  // Map staff to unified search results
  const staffResults: SearchResultItem[] = staff.map(sf => {
    const tscPart = sf.tscNo ? ` • TVETA/Reg: ${sf.tscNo}` : "";
    return {
      id: sf.id,
      type: "Staff",
      name: sf.fullName,
      subtext: `Emp No: ${sf.employeeNo}${tscPart} • Role: ${sf.role} (${sf.type})`,
      avatarInitials: sf.fullName.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase(),
      raw: sf
    };
  });

  // Map parents to unified search results
  const parentResults: SearchResultItem[] = parents.map(pt => {
    const childrenNames = students
      .filter(st => st.guardianId === pt.id || pt.linkedStudentIds.includes(st.id))
      .map(st => st.fullName)
      .join(", ");
    const childrenStr = childrenNames ? `Parents of: ${childrenNames}` : "No linked children";
    return {
      id: pt.id,
      type: "Parent",
      name: pt.fullName,
      subtext: `Phone: ${pt.phone} • Email: ${pt.email} • ${childrenStr}`,
      avatarInitials: pt.fullName.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase(),
      raw: pt
    };
  });

  const allItems: SearchResultItem[] = [
    ...studentResults,
    ...staffResults,
    ...parentResults
  ];

  const filtered = query.trim() === "" 
    ? [] 
    : allItems.filter(item => {
        const q = query.toLowerCase().trim();
        const nameMatch = item.name.toLowerCase().includes(q);
        const subtextMatch = item.subtext.toLowerCase().includes(q);
        
        // Explicit fields matching
        const admMatch = item.type === "Student" && item.raw.admissionNo && item.raw.admissionNo.toLowerCase().includes(q);
        const empMatch = item.type === "Staff" && item.raw.employeeNo && item.raw.employeeNo.toLowerCase().includes(q);
        const tscMatch = item.type === "Staff" && item.raw.tscNo && item.raw.tscNo.toLowerCase().includes(q);
        
        return nameMatch || subtextMatch || admMatch || empMatch || tscMatch;
      });

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedProfile) {
          setSelectedProfile(null);
        } else {
          onClose();
        }
      } else if (!selectedProfile) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedIndex(prev => (prev + 1) % Math.max(1, filtered.length));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (filtered[selectedIndex]) {
            setSelectedProfile(filtered[selectedIndex]);
          }
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filtered, selectedIndex, onClose, selectedProfile]);

  const handleNavigateToDirectory = (item: SearchResultItem) => {
    if (item.type === "Student") {
      onNavigate("students");
    } else if (item.type === "Staff") {
      if (item.raw.type === "Teaching") {
        onNavigate("teachers");
      } else {
        onNavigate("non_teaching_staff");
      }
    } else if (item.type === "Parent") {
      onNavigate("parents");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-[10vh] z-[999] p-4 animate-fade-in text-slate-800" onClick={onClose}>
      <div 
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]"
        onClick={e => e.stopPropagation()}
      >
        {selectedProfile ? (
          /* Profile Details Card Section */
          <div className="flex flex-col h-full overflow-y-auto">
            {/* Header */}
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-start justify-between relative">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center font-black text-lg shadow-sm border ${
                  selectedProfile.type === "Student" ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                  selectedProfile.type === "Staff" ? "bg-blue-100 text-blue-800 border-blue-200" :
                  "bg-rose-100 text-rose-800 border-rose-200"
                }`}>
                  {selectedProfile.avatarInitials}
                </div>
                <div>
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-1 ${getCategoryColor(selectedProfile.type)}`}>
                    {selectedProfile.type}
                  </span>
                  <h3 className="text-base font-black text-slate-900 tracking-tight leading-none mt-0.5">{selectedProfile.name}</h3>
                  <p className="text-[11px] font-semibold text-slate-400 mt-1">Directory Profile Card</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1.5 rounded-lg hover:bg-slate-200/50 transition-all cursor-pointer"
              >
                ← Back
              </button>
            </div>

            {/* Content Details Grid */}
            <div className="p-6 space-y-4 flex-1">
              {selectedProfile.type === "Student" && (() => {
                const st = selectedProfile.raw;
                const cls = classes.find(c => c.id === st.classId);
                const stream = streams.find(s => s.id === st.streamId);
                const parent = parents.find(p => p.id === st.guardianId);

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Admission Number</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{st.admissionNo || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Status</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{st.status || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Academic Class</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{cls?.name || "Unassigned"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Class Stream</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{stream?.name || "Unassigned"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Gender</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{st.gender || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Date of Birth</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{st.dateOfBirth || "N/A"}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">Guardian Contact Information</h4>
                      {parent ? (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex flex-col gap-1.5 text-xs text-slate-600">
                          <p className="font-bold text-slate-800">{parent.fullName}</p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                            <Phone className="w-3 h-3" />
                            <span>{parent.phone}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                            <Mail className="w-3 h-3" />
                            <span>{parent.email}</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs italic text-slate-400">No primary guardian currently assigned.</p>
                      )}
                    </div>

                    {/* Financial state quick overview */}
                    <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-4">
                      <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100">
                        <span className="text-[10px] uppercase font-bold text-rose-700">Fee Balance</span>
                        <p className="text-xs font-black text-rose-800 mt-0.5">KES {st.balance?.toLocaleString() || 0}</p>
                      </div>
                      <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                        <span className="text-[10px] uppercase font-bold text-emerald-700">Prepaid Credits</span>
                        <p className="text-xs font-black text-emerald-800 mt-0.5 font-mono">KES {st.prepaid?.toLocaleString() || 0}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {selectedProfile.type === "Staff" && (() => {
                const sf = selectedProfile.raw;
                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Employee Number</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.employeeNo || "N/A"}</p>
                      </div>
                      {sf.tscNo && (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <span className="text-[10px] uppercase font-bold text-slate-400">TVETA / Trainer Reg</span>
                          <p className="text-xs font-black text-indigo-700 mt-0.5 font-mono">{sf.tscNo}</p>
                        </div>
                      )}
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Staff Type</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.type || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 col-span-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Assigned Workload Role</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.role || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Status</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.status || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Leave Balance</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5 font-mono">{sf.leaveBalance ?? 0} Days</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Department</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.departmentId || "General"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Date of Joining</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{sf.dateOfJoining || "N/A"}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">Contact details</h4>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{sf.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                          <Mail className="w-3.5 h-3.5" />
                          <span>{sf.email}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {selectedProfile.type === "Parent" && (() => {
                const pt = selectedProfile.raw;
                const linkedKids = students.filter(
                  st => st.guardianId === pt.id || pt.linkedStudentIds?.includes(st.id)
                );

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Occupation</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{pt.occupation || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Parent Portal Key</span>
                        <p className="text-xs font-bold text-slate-700 mt-0.5 font-mono">{pt.parentPortalLogin || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 col-span-2">
                        <div className="flex items-center gap-1.5 mb-1 text-slate-400">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="text-[10px] uppercase font-bold">Residential Address</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-700">{pt.address || "No address on file"}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">Direct Contact Channels</h4>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{pt.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                          <Mail className="w-3.5 h-3.5" />
                          <span>{pt.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Linked children listing */}
                    <div className="border-t border-slate-100 pt-4">
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">Linked Student Profiles ({linkedKids.length})</h4>
                      {linkedKids.length > 0 ? (
                        <div className="space-y-1.5">
                          {linkedKids.map(kid => {
                            const cls = classes.find(c => c.id === kid.classId);
                            const stream = streams.find(s => s.id === kid.streamId);
                            return (
                              <button
                                key={kid.id}
                                type="button"
                                onClick={() => {
                                  // Switch to looking at this student's profile!
                                  const studentRes = studentResults.find(r => r.id === kid.id);
                                  if (studentRes) {
                                    setSelectedProfile(studentRes);
                                  }
                                }}
                                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 rounded-xl flex items-center justify-between transition-all cursor-pointer"
                              >
                                <div>
                                  <p className="text-xs font-bold text-slate-800">{kid.fullName}</p>
                                  <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                                    Adm: {kid.admissionNo} • {cls?.name || "No Class"} {stream?.name || ""}
                                  </p>
                                </div>
                                <span className="text-[10px] font-bold text-indigo-600 hover:underline">View Profile →</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs italic text-slate-400">No students are currently linked to this guardian profile.</p>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Bottom Actions Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-600 font-bold border border-slate-200 rounded-xl shadow-3xs cursor-pointer transition-all"
              >
                ← Back to search results
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigateToDirectory(selectedProfile)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-3xs cursor-pointer transition-all"
                >
                  View full registry →
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl cursor-pointer transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Search Directory & Selection Section */
          <>
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search students, staff, parents by name..."
                className="bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none w-full font-medium"
                autoFocus
              />
              <button 
                type="button"
                onClick={onClose}
                className="p-1 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5 min-h-[300px] bg-white">
              {query.trim() === "" ? (
                <div className="py-12 text-center text-slate-400 max-w-sm mx-auto">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Search className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Search College Directory</h4>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-normal">
                    Type a student's <strong className="text-slate-700 font-extrabold">Admission No</strong>, staff <strong className="text-slate-700 font-extrabold">Employee No</strong>, <strong className="text-slate-700 font-extrabold">TVETA Reg No</strong>, or any name to view their profile instantly.
                  </p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Command className="w-8 h-8 mx-auto opacity-40 mb-2 text-slate-300" />
                  <p className="text-xs font-semibold text-slate-500">No matches found for "{query}"</p>
                  <p className="text-[10px] text-slate-400 mt-1">Try verifying the admission number, employee number, TVETA reg number or spelling</p>
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      onClick={() => setSelectedProfile(item)}
                      className={`w-full text-left p-3 rounded-xl flex items-start gap-3 transition-all cursor-pointer ${
                        isSelected 
                          ? "bg-slate-100 text-slate-900 shadow-3xs" 
                          : "hover:bg-slate-50/70 text-slate-700"
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                        item.type === "Student" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" :
                        item.type === "Staff" ? "bg-blue-50 text-blue-800 border border-blue-100" :
                        "bg-rose-50 text-rose-800 border border-rose-100"
                      }`}>
                        {item.avatarInitials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold block truncate text-slate-800">{item.name}</span>
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${getCategoryColor(item.type)}`}>
                            {item.type}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed truncate font-medium">
                          {item.subtext}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="self-center p-1 bg-white border border-slate-200 rounded shadow-3xs shrink-0 text-[10px] font-extrabold text-slate-500 flex items-center gap-0.5">
                          <span>Enter</span>
                          <CornerDownLeft className="w-3 h-3 text-slate-400" />
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Keyboard Footer helper */}
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <ArrowUp className="w-3 h-3 text-slate-400" />
                  <ArrowDown className="w-3 h-3 text-slate-400" />
                  <span>Navigate</span>
                </span>
                <span className="flex items-center gap-1">
                  <CornerDownLeft className="w-3 h-3 text-slate-400" />
                  <span>View Details</span>
                </span>
              </div>
              <span>Role: <strong className="text-slate-600">{currentRole}</strong></span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
