/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import TimetablingView from "./components/TimetablingView";
import ModuleViewsController from "./components/ModuleViewsController";
import AlumniClearanceView from "./components/AlumniClearanceView";
import TranscriptStandalonePage from "./components/TranscriptStandalonePage";
import MarksAuditStandalonePage from "./components/MarksAuditStandalonePage";
import { PublicOnlineApplicationPortal } from "./components/PublicOnlineApplicationPortal";
import { PublicWebsiteView } from "./components/PublicWebsiteView";
import LoginView from "./components/LoginView";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { NotificationPopover, getRoleNotifications, NotificationBellButton } from "./components/NotificationPopover";
import { RoleIcon } from "./components/RoleIcon";
import SupabaseConnectModal from "./components/SupabaseConnectModal";
import VpsDatabaseDiagnosticWidget from "./components/VpsDatabaseDiagnosticWidget";
import { UserProfileModal } from "./components/UserProfileModal";
import { DirectUserPortalAccessModal } from "./components/DirectUserPortalAccessModal";
import { AccessUserPortalTarget } from "./components/UserPortalGatewayView";
import { WebsiteCmsModal } from "./components/WebsiteCmsModal";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { ErpScreenViewModal } from "./components/ErpScreenViewModal";
import { isSystemDeveloperOnly, isTopSystemAdmin } from "./lib/accessControl";
import { getVisibleModulesForUser } from "./utils/userPortalDirectory";
import { getProfilePhotoUrl } from "./lib/avatarUtils";
import { getUserProfile } from "./lib/userProfileSync";
import { isSupabaseConfigured } from "./lib/supabase";
import { evaluateSystemExecutionMode } from "./lib/apiMode";
import { getRealtimeSocket, joinRoleChannel } from "./lib/socketClient";
import { EastportCollegeDatabase, INITIAL_ROLE_PERMISSIONS, INITIAL_DAYS, INITIAL_MEALS, INITIAL_USER_ACCOUNTS } from "./db";
import { reconcileGraduatedAlumni, reconcileUserAccounts } from "./utils/reconcileUsersAndAlumni";
import { DataConsistencyService } from "./services/dataConsistencyService";
import { getSchoolBrandOptions } from "./lib/logoPresets";
import {
  getCurrentRoutePath,
  getCurrentRouteQuery,
  navigateToCleanRoute,
  normalizeLegacyHashUrl,
  resolveAppRouteKind,
  ROUTE_CHANGE_EVENT
} from "./utils/cleanUrlRouter";
import {
  UserRole,
  UserAccount,
  StudentStatus,
  Applicant,
  Student,
  Parent,
  Staff,
  StaffType,
  StaffLeaveRequest,
  AcademicYear,
  Term,
  Classroom,
  SchoolClass,
  ClassStream,
  Subject,
  TimetablePeriod,
  TimetableDay,
  TimetableEntry,
  SubjectLessonRequirement,
  TeacherWorkload,
  SubstituteLesson,
  TimetableConflict,
  TimetableVersion,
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
  Book as LibraryBook,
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
import { GraduationCap, Bell, Shield, ShieldCheck, Users, ArrowRight, Calendar, Server, HelpCircle, Monitor, Search, ChevronDown, Plus, Menu, Building, RefreshCw, AlertTriangle, AlertCircle, CheckCircle2, Database, Globe, Lock as LockIcon, X, Command, CornerDownLeft, ArrowUp, ArrowDown, User, Mail, Phone, MapPin, LogOut, Wifi, WifiOff, Zap, Radio, Book, Camera, Info } from "lucide-react";

// 1. Initialize DB parameters once on startup outside render lifecycle
if (typeof window !== "undefined") {
  try {
    EastportCollegeDatabase.initialize();
  } catch (err) {
    console.warn("[Database Init Warning]:", err);
  }
}

export default function App() {
  // Run non-blocking local-only data consistency audit in idle background slice after mount
  // Strictly read-only with respect to the live VPS database (never pushes background mutations)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        DataConsistencyService.enforceGlobalConsistency({ logAuditTrail: false, skipServerPush: true });
      } catch (err) {
        console.warn("[Background Consistency Audit]:", err);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  // 2. Load React States with local persisted tables on mount
  const [profile, setProfile] = useState<SchoolProfile>(() => EastportCollegeDatabase.get<SchoolProfile>("profile"));
  const [years, setYears] = useState<AcademicYear[]>(() => EastportCollegeDatabase.get<AcademicYear[]>("years"));
  const [terms, setTerms] = useState<Term[]>(() => EastportCollegeDatabase.get<Term[]>("terms"));
  const [classes, setClasses] = useState<SchoolClass[]>(() => EastportCollegeDatabase.get<SchoolClass[]>("classes"));
  const [streams, setStreams] = useState<ClassStream[]>(() => EastportCollegeDatabase.get<ClassStream[]>("streams"));
  const [subjects, setSubjects] = useState<Subject[]>(() => EastportCollegeDatabase.get<Subject[]>("subjects"));
  const [rooms, setRooms] = useState<Classroom[]>(() => EastportCollegeDatabase.get<Classroom[]>("rooms"));
  const [staff, setStaff] = useState<Staff[]>(() => EastportCollegeDatabase.get<Staff[]>("staff"));
  const [parents, setParents] = useState<Parent[]>(() => EastportCollegeDatabase.get<Parent[]>("parents"));
  const [students, setStudents] = useState<Student[]>(() => EastportCollegeDatabase.get<Student[]>("students"));
  const [applicants, setApplicants] = useState<Applicant[]>(() => EastportCollegeDatabase.get<Applicant[]>("applicants"));
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubjectAllocation[]>(() => EastportCollegeDatabase.get<TeacherSubjectAllocation[]>("teacher_subjects"));

  // Timetabling
  const [periods, setPeriods] = useState<TimetablePeriod[]>(() => EastportCollegeDatabase.get<TimetablePeriod[]>("timetable_periods"));
  const [days, setDays] = useState<TimetableDay[]>(() => {
    const existing = EastportCollegeDatabase.get<TimetableDay[]>("timetable_days");
    if (!existing || existing.length === 0) return INITIAL_DAYS;
    const hasSat = existing.some((d) => d.name.toLowerCase() === "saturday");
    const hasSun = existing.some((d) => d.name.toLowerCase() === "sunday");
    if (!hasSat || !hasSun) {
      const updated = [...existing];
      if (!hasSat) updated.push({ id: "SAT", name: "Saturday" });
      if (!hasSun) updated.push({ id: "SUN", name: "Sunday" });
      EastportCollegeDatabase.save("timetable_days", updated, { skipServerPush: true });
      return updated;
    }
    return existing;
  });
  const [entries, setEntries] = useState<TimetableEntry[]>(() => EastportCollegeDatabase.get<TimetableEntry[]>("timetable_entries"));
  const [workloads, setWorkloads] = useState<TeacherWorkload[]>(() => EastportCollegeDatabase.get<TeacherWorkload[]>("teacher_workload"));
  const [requirements, setRequirements] = useState<SubjectLessonRequirement[]>(() => EastportCollegeDatabase.get<SubjectLessonRequirement[]>("subject_requirements"));
  const [substitutes, setSubstitutes] = useState<SubstituteLesson[]>(() => EastportCollegeDatabase.get<SubstituteLesson[]>("substitute_lessons"));

  // Remaining lists
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendance[]>(() => EastportCollegeDatabase.get<StaffAttendance[]>("staff_attendance"));
  const [studentAttendance, setStudentAttendance] = useState<StudentClassAttendance[]>(() => EastportCollegeDatabase.get<StudentClassAttendance[]>("student_attendance"));
  const [exams, setExams] = useState<Exam[]>(() => EastportCollegeDatabase.get<Exam[]>("exams"));
  const [examMarks, setExamMarks] = useState<ExamMark[]>(() => {
    return EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
  });
  const [gradingScales, setGradingScales] = useState<GradeScale[]>(() => EastportCollegeDatabase.get<GradeScale[]>("grading_scales"));
  const [feeCategories, setFeeCategories] = useState<FeeCategory[]>(() => EastportCollegeDatabase.get<FeeCategory[]>("fee_categories"));
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>(() => EastportCollegeDatabase.get<FeeStructure[]>("fee_structures"));
  const [feeBills, setFeeBills] = useState<StudentFeeBill[]>(() => EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills"));
  const [feeReceipts, setFeeReceipts] = useState<FeeReceipt[]>(() => EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts"));
  const [expenses, setExpenses] = useState<SchoolExpense[]>(() => EastportCollegeDatabase.get<SchoolExpense[]>("expenses"));
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => EastportCollegeDatabase.get<Announcement[]>("announcements"));
  const [dms, setDms] = useState<DirectMessage[]>(() => EastportCollegeDatabase.get<DirectMessage[]>("dms"));
  const [books, setBooks] = useState<LibraryBook[]>(() => EastportCollegeDatabase.get<LibraryBook[]>("books"));
  const [bookIssues, setBookIssues] = useState<BookIssue[]>(() => EastportCollegeDatabase.get<BookIssue[]>("book_issues"));
  const [assets, setAssets] = useState<SchoolAsset[]>(() => EastportCollegeDatabase.get<SchoolAsset[]>("assets"));
  const [vehicles, setVehicles] = useState<TransportVehicle[]>(() => EastportCollegeDatabase.get<TransportVehicle[]>("vehicles"));
  const [routes, setRoutes] = useState<TransportRoute[]>(() => EastportCollegeDatabase.get<TransportRoute[]>("routes"));
  const [studentTransport, setStudentTransport] = useState<StudentTransportAssignment[]>(() => EastportCollegeDatabase.get<StudentTransportAssignment[]>("student_transport"));
  const [dorms, setDorms] = useState<Dormitory[]>(() => EastportCollegeDatabase.get<Dormitory[]>("dorms"));
  const [beds, setBeds] = useState<DormBed[]>(() => EastportCollegeDatabase.get<DormBed[]>("beds"));
  const [discipline, setDiscipline] = useState<DisciplineIncident[]>(() => EastportCollegeDatabase.get<DisciplineIncident[]>("discipline"));
  const [clinic, setClinic] = useState<ClinicVisit[]>(() => EastportCollegeDatabase.get<ClinicVisit[]>("clinic"));
  const [meals, setMeals] = useState<MealPlan[]>(() => {
    const existing = EastportCollegeDatabase.get<MealPlan[]>("meals");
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
      EastportCollegeDatabase.save("meals", updated, { skipServerPush: true });
      return updated;
    }
    return existing;
  });
  const [mealSubs, setMealSubs] = useState<StudentMealSubscription[]>(() => EastportCollegeDatabase.get<StudentMealSubscription[]>("meal_subs"));
  const [files, setFiles] = useState<SchoolFile[]>(() => EastportCollegeDatabase.get<SchoolFile[]>("files"));
  const [auditLogs, setAuditLogs] = useState<SystemAuditLog[]>(() => EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs"));
  const [assignments, setAssignments] = useState<Assignment[]>(() => EastportCollegeDatabase.get<Assignment[]>("assignments"));
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(() => EastportCollegeDatabase.get<AssignmentSubmission[]>("assignment_submissions"));
  const [events, setEvents] = useState<SchoolEvent[]>(() => EastportCollegeDatabase.get<SchoolEvent[]>("events"));
  const [eventParticipants, setEventParticipants] = useState<EventParticipant[]>(() => EastportCollegeDatabase.get<EventParticipant[]>("event_participants"));

  // 3. Application Portal States
  const [activeTab, setActiveTab] = useState(() => {
    const q = getCurrentRouteQuery();
    if (q.tab) return q.tab;
    const p = getCurrentRoutePath().toLowerCase();
    if (p === "/academics" || p.startsWith("/academics/")) return "academics";
    return "dashboard";
  });
  const [simulatedRole, setSimulatedRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem("eastport_college_simulated_role");
    if (saved && Object.values(UserRole).includes(saved as UserRole)) {
      return saved as UserRole;
    }
    return UserRole.ADMIN;
  });

  useEffect(() => {
    localStorage.setItem("eastport_college_simulated_role", simulatedRole);
  }, [simulatedRole]);

  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>(() => {
    const perms = EastportCollegeDatabase.get<Record<string, string[]>>("role_permissions") || {};
    const merged: Record<string, string[]> = {};

    // Populate baseline modules from INITIAL_ROLE_PERMISSIONS or persisted perms
    Object.keys(INITIAL_ROLE_PERMISSIONS).forEach(modKey => {
      const defaultRoles = INITIAL_ROLE_PERMISSIONS[modKey] || [];
      const currentRoles = Array.isArray(perms[modKey]) ? [...perms[modKey]] : [...defaultRoles];
      // System Developer must always retain access to all modules to prevent self-lockout
      if (!currentRoles.includes("System Developer")) {
        currentRoles.push("System Developer");
      }
      merged[modKey] = currentRoles;
    });

    // Merge any additional custom keys that may have been created
    Object.keys(perms).forEach(modKey => {
      if (!merged[modKey] && Array.isArray(perms[modKey])) {
        merged[modKey] = [...perms[modKey]];
      }
    });

    // developer_controls must ONLY be accessible to System Developer
    merged["developer_controls"] = ["System Developer"];

    // data_consistency must NOT be accessible to Principal / Director or School Admin
    if (merged["data_consistency"]) {
      merged["data_consistency"] = merged["data_consistency"].filter(
        r => r !== "Principal / Director" && r !== "School Admin"
      );
    }

    if (merged && !merged.teachers && !merged.non_teaching_staff) {
      const basePerms = merged.staff || ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "System Auditor"];
      merged.teachers = [...basePerms];
      merged.non_teaching_staff = [...basePerms];
    }
    const restrictedForStudent = [
      "students", "parents", "teachers", "non_teaching_staff", "staff_leave", "admin_attendance", "reception", "visitor_gate_book",
      "admissions", "curriculum", "auto_scheduler", "auto-scheduler", "attendance", "finance_overview", "procurement", "inventory",
      "discipline", "reports", "data_consistency", "data_import", "developer_controls", "administration", "settings"
    ];
    restrictedForStudent.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Student");
      }
    });
    const restrictedForParent = [
      "students", "parents", "teachers", "non_teaching_staff", "staff_leave", "admin_attendance", "reception", "visitor_gate_book",
      "admissions", "curriculum", "auto_scheduler", "auto-scheduler", "attendance", "finance_overview", "procurement", "inventory",
      "discipline", "reports", "data_consistency", "data_import", "developer_controls", "administration", "settings"
    ];
    restrictedForParent.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Parent / Guardian" && r !== "Parent");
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
    const restrictedForTeacher = ["teachers", "non_teaching_staff", "finance_ledger", "procurement", "inventory", "administration", "settings", "exam_access_cards"];
    restrictedForTeacher.forEach(mod => {
      if (merged[mod]) {
        merged[mod] = merged[mod].filter((r: string) => r !== "Teacher" && r !== "Class Teacher");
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
      if (merged.exam_access_cards) {
        merged.exam_access_cards = merged.exam_access_cards.filter((r: string) => r !== rName);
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
    const list = EastportCollegeDatabase.get<string[]>("role_editing_controllers") || ["Super Admin", "System Developer", "School Admin"];
    if (!list.includes("Super Admin")) list.push("Super Admin");
    if (!list.includes("System Developer")) list.push("System Developer");
    return list;
  });
  const [lockSimulatedSwitcher, setLockSimulatedSwitcher] = useState<boolean>(() => {
    const val = EastportCollegeDatabase.get<boolean>("lock_simulated_switcher");
    return val !== undefined ? val : false;
  });
  const [isSwitcherUnlocked, setIsSwitcherUnlocked] = useState<boolean>(false);

  // Developer Feature Flags & Module Disablement States
  const [disabledModules, setDisabledModules] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("eastport_college_disabled_modules_v1") || localStorage.getItem("dongle_scholar_disabled_modules_v1");
      if (raw) return JSON.parse(raw);
    } catch {}
    return EastportCollegeDatabase.get<string[]>("disabled_modules") || [];
  });

  const [disabledSubmodules, setDisabledSubmodules] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("eastport_college_disabled_submodules_v1") || localStorage.getItem("dongle_scholar_disabled_submodules_v1");
      if (raw) return JSON.parse(raw);
    } catch {}
    return EastportCollegeDatabase.get<string[]>("disabled_submodules") || [];
  });

  const [moduleDisableReasons, setModuleDisableReasons] = useState<Record<string, string>>(() => {
    return EastportCollegeDatabase.get<Record<string, string>>("module_disable_reasons") || {};
  });

  const handleToggleModule = (moduleId: string, enabled: boolean) => {
    setDisabledModules((prev) => {
      const updated = enabled ? prev.filter((id) => id !== moduleId) : [...new Set([...prev, moduleId])];
      EastportCollegeDatabase.save("disabled_modules" as any, updated);
      localStorage.setItem("eastport_college_disabled_modules_v1", JSON.stringify(updated));
      return updated;
    });
  };

  const handleToggleSubmodule = (submoduleId: string, enabled: boolean) => {
    setDisabledSubmodules((prev) => {
      const updated = enabled ? prev.filter((id) => id !== submoduleId) : [...new Set([...prev, submoduleId])];
      EastportCollegeDatabase.save("disabled_submodules" as any, updated);
      localStorage.setItem("eastport_college_disabled_submodules_v1", JSON.stringify(updated));
      return updated;
    });
  };

  const handleUpdateDisableReason = (moduleId: string, reason: string) => {
    setModuleDisableReasons((prev) => {
      const updated = { ...prev, [moduleId]: reason };
      EastportCollegeDatabase.save("module_disable_reasons" as any, updated);
      return updated;
    });
  };

  // User Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return (localStorage.getItem("eastport_college_is_logged_in") === "true" || localStorage.getItem("dongle_scholar_is_logged_in") === "true" || localStorage.getItem("myshule_is_logged_in") === "true");
  });

  // Offline Sync State
  const [isOffline, setIsOffline] = useState<boolean>(() => {
    const saved = (localStorage.getItem("eastport_college_offline_mode") || localStorage.getItem("dongle_scholar_offline_mode") || localStorage.getItem("myshule_offline_mode"));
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
      const raw = (localStorage.getItem("eastport_college_pending_sync_queue") || localStorage.getItem("dongle_scholar_pending_sync_queue") || localStorage.getItem("myshule_pending_sync_queue"));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState<boolean>(false);
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState<boolean>(false);
  const [userProfileModalOpen, setUserProfileModalOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState<boolean>(false);
  const [isScreenViewModalOpen, setIsScreenViewModalOpen] = useState<boolean>(false);

  // Dynamic window resize listener to ensure flawless layout updates across devices
  useEffect(() => {
    const handleWindowResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileSidebarOpen(false);
      }
    };
    const handleOpenScreenView = () => setIsScreenViewModalOpen(true);
    window.addEventListener("resize", handleWindowResize, { passive: true });
    window.addEventListener("open_erp_screen_view_modal", handleOpenScreenView);
    return () => {
      window.removeEventListener("resize", handleWindowResize);
      window.removeEventListener("open_erp_screen_view_modal", handleOpenScreenView);
    };
  }, []);
  const [execModeState, setExecModeState] = useState<{ activeMode: 'simulator' | 'live_vps'; status: string; details: string; latencyMs: number }>({
    activeMode: 'simulator',
    status: 'fallback',
    details: 'Evaluating Execution Mode...',
    latencyMs: 0
  });

  // Authentic Real-time Notification Popups & Toasts State
  interface LiveToastItem {
    id: string;
    type: "success" | "info" | "warning" | "error";
    title: string;
    message: string;
    time: string;
    targetTab?: string;
    actionText?: string;
  }

  const [liveToasts, setLiveToasts] = useState<LiveToastItem[]>([]);

  const addLiveToast = useCallback((toast: {
    type: "success" | "info" | "warning" | "error";
    title: string;
    message: string;
    targetTab?: string;
    actionText?: string;
  }) => {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const time = new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
    const item: LiveToastItem = { ...toast, id, time };
    setLiveToasts(prev => [item, ...prev].slice(0, 5));

    // Auto-dismiss after 6.5s
    setTimeout(() => {
      setLiveToasts(prev => prev.filter(t => t.id !== id));
    }, 6500);
  }, []);

  const refreshExecMode = () => {
    evaluateSystemExecutionMode().then((res) => {
      setExecModeState((prev) => {
        if (prev.activeMode !== res.activeMode) {
          EastportCollegeDatabase.logAction(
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

  // =========================================================================
  // 5-MINUTE INACTIVITY AUTO-LOGOUT GOVERNANCE (300 SECONDS)
  // =========================================================================
  useEffect(() => {
    if (!isLoggedIn) return;

    const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes (300,000 ms)
    let timeoutId: any = null;

    const performInactivityLogout = () => {
      localStorage.removeItem("eastport_college_is_logged_in");
      localStorage.removeItem("dongle_scholar_is_logged_in");
      localStorage.removeItem("myshule_is_logged_in");
      localStorage.removeItem("eastport_college_current_user");
      localStorage.removeItem("dongle_scholar_current_user");
      sessionStorage.removeItem("eastport_impersonated_session");
      setImpersonatedSession(null);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("eastport_inactivity_logout", "true");
      }
      setCurrentUser(null);
      setIsLoggedIn(false);
      setProfileDropdownOpen(false);
      EastportCollegeDatabase.logAction(
        "Auto Logout (Inactivity)",
        simulatedRole || "User",
        "Session automatically terminated due to 5 minutes of inactivity for institutional security.",
        "Authentication & Security"
      );
    };

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(performInactivityLogout, INACTIVITY_TIMEOUT_MS);
    };

    // User interaction events across browser viewport
    const activityEvents = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"];
    
    // Throttle activity event handling to avoid unnecessary CPU overhead
    let lastActivity = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastActivity > 1000) {
        lastActivity = now;
        resetTimer();
      }
    };

    // Initialize the countdown
    resetTimer();

    // Attach passive listeners
    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [isLoggedIn, simulatedRole]);

  // Real-Time Multi-User Socket.io Subscription Effect
  useEffect(() => {
    joinRoleChannel(simulatedRole);

    const socket = getRealtimeSocket();

    const handleRealtimeMark = (data: any) => {
      console.log("Real-time Socket Event: Mark Changed", data);
    };

    const handleRealtimeFee = (data: any) => {
      console.log("Real-time Socket Event: Fee Payment Received", data);
      // Reload receipts and fee bills from database
      const freshReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [];
      const freshBills = EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills") || [];
      const freshStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      setFeeReceipts(freshReceipts);
      setFeeBills(freshBills);
      setStudents(freshStudents);

      addLiveToast({
        type: "success",
        title: "Fee Payment Received & Credited",
        message: data?.receipt?.amount
          ? `KES ${Number(data.receipt.amount).toLocaleString()} received for ${data.receipt.studentName || "Student"} (Ref: ${data.receipt.referenceNo || "M-Pesa"}).`
          : "Incoming fee transaction posted directly to student financial ledger.",
        targetTab: "finance_ledger",
        actionText: "View Ledger"
      });
    };

    const handleRealtimeDbSync = (data: any) => {
      console.log("Real-time Socket Event: Database Sync", data);
      if (data?.stores) {
        Object.entries(data.stores).forEach(([k, v]) => {
          try {
            EastportCollegeDatabase.save(k, v, { skipServerPush: true });
          } catch {}
        });
        if (data.stores.students) {
          const validStudents = Array.isArray(data.stores.students)
            ? (data.stores.students as Student[]).filter(s => !EastportCollegeDatabase.isObsoleteMockStudent(s))
            : [];
          setStudents(validStudents);
        }
        if (data.stores.fee_bills) setFeeBills(data.stores.fee_bills);
        if (data.stores.fee_receipts) setFeeReceipts(data.stores.fee_receipts);
        if (data.stores.staff) setStaff(data.stores.staff);
        if (data.stores.parents) setParents(data.stores.parents);
        if (data.stores.applicants) setApplicants(data.stores.applicants);
        if (Array.isArray(data.stores.inquiries)) {
          try {
            localStorage.setItem("reception_admission_inquiries", JSON.stringify(data.stores.inquiries));
            EastportCollegeDatabase.save("inquiries", data.stores.inquiries, { skipServerPush: true });
            window.dispatchEvent(new CustomEvent("admissions_application_submitted", {
              detail: { inquiries: data.stores.inquiries }
            }));
          } catch {}
        }
        if (Array.isArray(data.stores.leads)) {
          try {
            localStorage.setItem("eastport_admission_leads", JSON.stringify(data.stores.leads));
            EastportCollegeDatabase.save("leads", data.stores.leads, { skipServerPush: true });
          } catch {}
        }
        if (data.stores.announcements) setAnnouncements(data.stores.announcements);
        if (data.stores.classes) setClasses(data.stores.classes);
        if (data.stores.exams) setExams(data.stores.exams);
        if (data.stores.fee_structures) setFeeStructures(data.stores.fee_structures);
        if (data.stores.exam_marks) setExamMarks(data.stores.exam_marks);
        if (data.stores.attendance) setStudentAttendance(data.stores.attendance);
        if (data.stores.events && Array.isArray(data.stores.events)) {
          setEvents(data.stores.events);
          window.dispatchEvent(new CustomEvent("eastport_events_updated", { detail: data.stores.events }));
        }
        if (data.stores.website_cms && typeof data.stores.website_cms === "object") {
          try {
            localStorage.setItem("eastport_website_cms", JSON.stringify(data.stores.website_cms));
          } catch {}
          window.dispatchEvent(new CustomEvent("eastport_website_cms_updated", { detail: data.stores.website_cms }));
        }
        if (
          data.stores.graduation_postings ||
          data.stores.graduation_list_entries ||
          data.stores.alumni_records ||
          data.stores.student_clearance_records
        ) {
          window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
        }
        if (data.stores.user_accounts) {
          try {
            const rawCur = localStorage.getItem("eastport_college_current_user");
            if (rawCur) {
              const cur = JSON.parse(rawCur);
              const freshMe = (data.stores.user_accounts as UserAccount[]).find(u => u.id === cur.id);
              if (freshMe) {
                setCurrentUser(freshMe);
                localStorage.setItem("eastport_college_current_user", JSON.stringify(freshMe));
              }
            }
          } catch {}
        }
      }
    };

    const handleRealtimeAdmitted = (data: any) => {
      console.log("Real-time Socket Event: Student Admitted", data);
      if (data.newStudent) {
        setStudents(prev => {
          if (prev.some(s => s.id === data.newStudent.id)) return prev;
          return [data.newStudent, ...prev];
        });
        addLiveToast({
          type: "success",
          title: "Student Enrolment Confirmed",
          message: `${data.newStudent.fullName} (${data.newStudent.admissionNo}) officially registered in ${data.newStudent.course || "Department"}.`,
          targetTab: "students",
          actionText: "Open Directory"
        });
      }
    };

    const handleRealtimeLibrary = (data: any) => {
      console.log("Real-time Socket Event: Library Catalog Updated", data);
    };

    const handleRealtimeVisitor = (data: any) => {
      console.log("Real-time Socket Event: Visitor Logged at Gate", data);
    };

    const handleRealtimeClinic = (data: any) => {
      console.log("Real-time Socket Event: Clinic Visit Logged", data);
    };

    const handleRealtimeInventory = (data: any) => {
      console.log("Real-time Socket Event: Inventory Requisition Updated", data);
    };

    const handleRealtimeTransport = (data: any) => {
      console.log("Real-time Socket Event: Transport Route Updated", data);
    };

    const handleRealtimeDorm = (data: any) => {
      console.log("Real-time Socket Event: Dormitory Roll Call Updated", data);
    };

    const handleRealtimeApplication = (data: any) => {
      console.log("Real-time Socket Event: Online Application Received", data);
      if (data?.applicant) {
        setApplicants(prev => {
          if (prev.some(a => a.id === data.applicant.id)) return prev;
          const next = [data.applicant, ...prev];
          EastportCollegeDatabase.save("applicants", next, { skipServerPush: true });
          return next;
        });
      }
      if (data?.inquiry && data.inquiry.id) {
        try {
          const curRaw = localStorage.getItem("reception_admission_inquiries");
          const cur = curRaw ? JSON.parse(curRaw) : [];
          const nextInq = [data.inquiry, ...(Array.isArray(cur) ? cur.filter((i: any) => i && i.id !== data.inquiry.id) : [])];
          localStorage.setItem("reception_admission_inquiries", JSON.stringify(nextInq));
          EastportCollegeDatabase.save("inquiries", nextInq, { skipServerPush: true });
          window.dispatchEvent(new CustomEvent("admissions_application_submitted", {
            detail: { applicant: data.applicant, inquiry: data.inquiry, lead: data.lead, inquiries: nextInq }
          }));
        } catch {}
      }
      if (data?.lead && data.lead.id) {
        try {
          const curRaw = localStorage.getItem("eastport_admission_leads");
          const cur = curRaw ? JSON.parse(curRaw) : [];
          const nextLeads = [data.lead, ...(Array.isArray(cur) ? cur.filter((l: any) => l && l.id !== data.lead.id) : [])];
          localStorage.setItem("eastport_admission_leads", JSON.stringify(nextLeads));
          EastportCollegeDatabase.save("leads", nextLeads, { skipServerPush: true });
        } catch {}
      }
      const subjectName = data?.applicant?.fullName || data?.inquiry?.studentName || data?.lead?.studentName;
      const subjectCourse = data?.applicant?.courseName || data?.applicant?.intendedGrade || data?.inquiry?.intendedGrade || "TVET Program";
      if (subjectName) {
        addLiveToast({
          type: "info",
          title: data?.type === "contact_inquiry" ? "New Website Course Inquiry" : "New Online Application Received",
          message: `${subjectName} submitted ${data?.type === "contact_inquiry" ? "an inquiry" : "an application"} for ${subjectCourse}.`,
          targetTab: "admissions",
          actionText: "Review Application"
        });
      }
    };

    const handleRealtimeSmsBroadcast = (data: any) => {
      console.log("Real-time Socket Event: SMS Broadcast", data);
      addLiveToast({
        type: "info",
        title: "SMS Broadcast Dispatched",
        message: `${data?.count || 1} SMS dispatched via ${data?.senderMask || "EASTPORTINT"} (Cost: KES ${(data?.totalCostKes || 0.8).toFixed(2)}).`,
        targetTab: "communication",
        actionText: "View Outbox"
      });
    };

    const handleRealtimeOtpDispatched = (data: any) => {
      console.log("Real-time Socket Event: OTP Dispatched", data);
      addLiveToast({
        type: "warning",
        title: "Security OTP Dispatched",
        message: `Verification code sent via ${data?.provider || "Onfon Media"} to ${data?.maskedPhone || "Authorized User"}.`,
        targetTab: "sms_otp",
        actionText: "Inspect Gateway"
      });
    };

    const handleCustomLiveToast = (e: any) => {
      if (e?.detail) {
        addLiveToast(e.detail);
      }
    };
    window.addEventListener("eastport-live-toast", handleCustomLiveToast);

    socket.on("realtime_mark_changed", handleRealtimeMark);
    socket.on("realtime_fee_received", handleRealtimeFee);
    socket.on("realtime_db_sync", handleRealtimeDbSync);
    socket.on("realtime_student_admitted", handleRealtimeAdmitted);
    socket.on("online_application_submitted", handleRealtimeApplication);
    socket.on("realtime_library_updated", handleRealtimeLibrary);
    socket.on("realtime_visitor_logged", handleRealtimeVisitor);
    socket.on("realtime_clinic_visit", handleRealtimeClinic);
    socket.on("realtime_inventory_updated", handleRealtimeInventory);
    socket.on("realtime_transport_updated", handleRealtimeTransport);
    socket.on("realtime_dorm_updated", handleRealtimeDorm);
    socket.on("realtime_sms_broadcast", handleRealtimeSmsBroadcast);
    socket.on("realtime_auth_otp_dispatched", handleRealtimeOtpDispatched);

    return () => {
      window.removeEventListener("eastport-live-toast", handleCustomLiveToast);
      socket.off("realtime_mark_changed", handleRealtimeMark);
      socket.off("realtime_fee_received", handleRealtimeFee);
      socket.off("realtime_db_sync", handleRealtimeDbSync);
      socket.off("realtime_student_admitted", handleRealtimeAdmitted);
      socket.off("online_application_submitted", handleRealtimeApplication);
      socket.off("realtime_library_updated", handleRealtimeLibrary);
      socket.off("realtime_visitor_logged", handleRealtimeVisitor);
      socket.off("realtime_clinic_visit", handleRealtimeClinic);
      socket.off("realtime_inventory_updated", handleRealtimeInventory);
      socket.off("realtime_transport_updated", handleRealtimeTransport);
      socket.off("realtime_dorm_updated", handleRealtimeDorm);
      socket.off("realtime_sms_broadcast", handleRealtimeSmsBroadcast);
      socket.off("realtime_auth_otp_dispatched", handleRealtimeOtpDispatched);
    };
  }, [simulatedRole, addLiveToast]);

  // Monitor hardware connection to switch status automatically
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      localStorage.setItem("eastport_college_offline_mode", "false");
    };

    const handleOffline = () => {
      setIsOffline(true);
      localStorage.setItem("eastport_college_offline_mode", "true");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Pull initial data stores from server on mount to ensure persistent multi-user data stickiness
  useEffect(() => {
    let isMounted = true;
    const pullInitialServerStores = async () => {
      try {
        const res = await fetch("/api/sync/pull");
        if (res.ok && isMounted) {
          const json = await res.json();
          if (json?.stores && typeof json.stores === "object") {
            const serverStores = json.stores;

            // 1. FIRST: Instantly populate React state in memory directly from live authoritative production DB
            if (serverStores.profile && typeof serverStores.profile === "object") {
              setProfile(serverStores.profile);
            }
            if (serverStores.years && Array.isArray(serverStores.years) && serverStores.years.length > 0) {
              setYears(serverStores.years);
            }
            if (serverStores.terms && Array.isArray(serverStores.terms) && serverStores.terms.length > 0) {
              setTerms(serverStores.terms);
            }
            if (serverStores.students && Array.isArray(serverStores.students)) {
              const cleanStudents = serverStores.students.filter((s: any) => !EastportCollegeDatabase.isObsoleteMockStudent(s));
              setStudents(cleanStudents);
              console.log(`[Sync Pull] Loaded and set ${cleanStudents.length} verified students in state.`);
            }
            if (serverStores.fee_bills && Array.isArray(serverStores.fee_bills)) {
              setFeeBills(serverStores.fee_bills);
            }
            if (serverStores.fee_receipts && Array.isArray(serverStores.fee_receipts)) {
              setFeeReceipts(serverStores.fee_receipts);
            }
            if (serverStores.fee_categories && Array.isArray(serverStores.fee_categories)) {
              setFeeCategories(serverStores.fee_categories);
            }
            if (serverStores.fee_structures && Array.isArray(serverStores.fee_structures)) {
              setFeeStructures(serverStores.fee_structures);
            }
            if (serverStores.expenses && Array.isArray(serverStores.expenses)) {
              setExpenses(serverStores.expenses);
            }
            if (serverStores.classes && Array.isArray(serverStores.classes)) {
              setClasses(serverStores.classes);
            }
            if (serverStores.streams && Array.isArray(serverStores.streams)) {
              setStreams(serverStores.streams);
            }
            if (serverStores.subjects && Array.isArray(serverStores.subjects)) {
              setSubjects(serverStores.subjects);
            }
            if (serverStores.rooms && Array.isArray(serverStores.rooms)) {
              setRooms(serverStores.rooms);
            }
            if (serverStores.staff && Array.isArray(serverStores.staff) && serverStores.staff.length > 0) {
              // Live production server staff strictly takes precedence over local cache defaults
              setStaff(serverStores.staff);
            }
            if (serverStores.parents && Array.isArray(serverStores.parents)) {
              setParents(serverStores.parents);
            }
            if (serverStores.applicants && Array.isArray(serverStores.applicants)) {
              setApplicants(serverStores.applicants);
            }
            if (Array.isArray(serverStores.inquiries) && serverStores.inquiries.length > 0) {
              try {
                localStorage.setItem("reception_admission_inquiries", JSON.stringify(serverStores.inquiries));
                window.dispatchEvent(new CustomEvent("admissions_application_submitted", {
                  detail: { inquiries: serverStores.inquiries }
                }));
              } catch {}
            }
            if (Array.isArray(serverStores.leads) && serverStores.leads.length > 0) {
              try {
                localStorage.setItem("eastport_admission_leads", JSON.stringify(serverStores.leads));
              } catch {}
            }
            if (serverStores.exam_marks && Array.isArray(serverStores.exam_marks)) {
              setExamMarks(serverStores.exam_marks);
            }
            if (serverStores.exams && Array.isArray(serverStores.exams)) {
              setExams(serverStores.exams);
            }
            if (serverStores.student_attendance && Array.isArray(serverStores.student_attendance)) {
              setStudentAttendance(serverStores.student_attendance);
            }
            if (serverStores.staff_attendance && Array.isArray(serverStores.staff_attendance)) {
              setStaffAttendance(serverStores.staff_attendance);
            }
            if (serverStores.announcements && Array.isArray(serverStores.announcements)) {
              setAnnouncements(serverStores.announcements);
            }
            if (serverStores.books && Array.isArray(serverStores.books)) {
              setBooks(serverStores.books);
            }
            if (serverStores.book_issues && Array.isArray(serverStores.book_issues)) {
              setBookIssues(serverStores.book_issues);
            }
            if (serverStores.assets && Array.isArray(serverStores.assets)) {
              setAssets(serverStores.assets);
            }
            if (serverStores.dorms && Array.isArray(serverStores.dorms)) {
              setDorms(serverStores.dorms);
            }
            if (serverStores.beds && Array.isArray(serverStores.beds)) {
              setBeds(serverStores.beds);
            }
            if (serverStores.events && Array.isArray(serverStores.events)) {
              setEvents(serverStores.events);
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent("eastport_events_updated", { detail: serverStores.events }));
              }, 120);
            }
            if (serverStores.website_cms && typeof serverStores.website_cms === "object" && Object.keys(serverStores.website_cms).length > 0) {
              try {
                localStorage.setItem("eastport_website_cms", JSON.stringify(serverStores.website_cms));
              } catch {}
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent("eastport_website_cms_updated", { detail: serverStores.website_cms }));
              }, 120);
            }
            if (serverStores.timetable_entries && Array.isArray(serverStores.timetable_entries)) {
              setEntries(serverStores.timetable_entries);
            }
            if (serverStores.files && Array.isArray(serverStores.files)) {
              setFiles(serverStores.files);
            }
            if (serverStores.audit_logs && Array.isArray(serverStores.audit_logs)) {
              setAuditLogs(serverStores.audit_logs);
            }

            // Locally reconcile graduated students -> alumni & deduplicate user_accounts after authoritative server pull
            if (Array.isArray(serverStores.students) && serverStores.students.length > 0) {
              const cleanStudents = serverStores.students.filter((s: any) => !EastportCollegeDatabase.isObsoleteMockStudent(s));
              const alumReconciled = reconcileGraduatedAlumni({
                students: cleanStudents,
                alumniRecords: Array.isArray(serverStores.alumni_records) ? serverStores.alumni_records : [],
                graduationPostings: Array.isArray(serverStores.graduation_postings) ? serverStores.graduation_postings : [],
                graduationListEntries: Array.isArray(serverStores.graduation_list_entries) ? serverStores.graduation_list_entries : [],
                clearanceRecords: Array.isArray(serverStores.student_clearance_records) ? serverStores.student_clearance_records : [],
              });
              if (alumReconciled.changed) {
                serverStores.students = alumReconciled.students;
                serverStores.alumni_records = alumReconciled.alumniRecords;
                serverStores.graduation_postings = alumReconciled.graduationPostings;
                serverStores.graduation_list_entries = alumReconciled.graduationListEntries;
                serverStores.student_clearance_records = alumReconciled.clearanceRecords;
                setStudents(alumReconciled.students);
              }
              const usersReconciled = reconcileUserAccounts({
                userAccounts: Array.isArray(serverStores.user_accounts) ? serverStores.user_accounts : (EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || INITIAL_USER_ACCOUNTS),
                staff: Array.isArray(serverStores.staff) ? serverStores.staff : [],
                students: alumReconciled.students,
                deletedUserIds: Array.isArray(serverStores.deleted_user_ids) ? serverStores.deleted_user_ids : [],
              });
              if (usersReconciled.stats.changed) {
                serverStores.user_accounts = usersReconciled.userAccounts;
              }
            }

            // Mark client as hydrated with authoritative live production state; UI mutations may now safely sync
            EastportCollegeDatabase.markServerHydrated();
            if (
              serverStores.graduation_postings ||
              serverStores.graduation_list_entries ||
              serverStores.alumni_records ||
              serverStores.student_clearance_records
            ) {
              setTimeout(() => window.dispatchEvent(new CustomEvent("eastport_graduation_synced")), 150);
            }

            // 2. SECOND: Persist stores into local cache using idle time-slicing so browser rendering and interaction never freeze
            const skipKeys = new Set(["consistency_audit_report"]);
            const entriesToPersist = Object.entries(serverStores).filter(
              ([k, v]) => v !== undefined && v !== null && !skipKeys.has(k)
            );
            
            const persistInChunks = (items: [string, any][], index = 0) => {
              if (!isMounted || index >= items.length) return;
              const [k, v] = items[index];
              try {
                EastportCollegeDatabase.save(k, v, { skipServerPush: true });
              } catch (saveErr) {
                console.warn(`[Sync Pull] Local storage write skipped for key "${k}":`, saveErr);
              }
              if (typeof window !== "undefined" && "requestIdleCallback" in window) {
                (window as any).requestIdleCallback(() => persistInChunks(items, index + 1), { timeout: 100 });
              } else {
                setTimeout(() => persistInChunks(items, index + 1), 16);
              }
            };
            persistInChunks(entriesToPersist);
          }
        }
      } catch {
        // Non-blocking offline fallback
      }
    };
    pullInitialServerStores();
    return () => { isMounted = false; };
  }, []);

  const handleSyncQueue = () => {
    if (pendingSyncQueue.length === 0) {
      setIsOffline(false);
      localStorage.setItem("eastport_college_offline_mode", "false");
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
      EastportCollegeDatabase.logAction(
        "Ledger Sync Completed",
        `System Auto-Sync`,
        `Successfully uploaded & merged ${pendingSyncQueue.length} offline ledger modifications to Eastport International Training College ERP.`,
        "Settings"
      );

      // Append individual logs for auditing visibility
      pendingSyncQueue.forEach(item => {
        EastportCollegeDatabase.logAction(
          `Synced: ${item.action}`,
          `Portal ${simulatedRole}`,
          `Offline commit: ${item.details}`,
          item.module
        );
      });

      // Reset sync queues
      setPendingSyncQueue([]);
      localStorage.removeItem("eastport_college_pending_sync_queue");
      localStorage.removeItem("dongle_scholar_pending_sync_queue");
      localStorage.removeItem("myshule_pending_sync_queue");
      setIsSyncing(false);
      setSyncProgress(0);
      setIsOffline(false);
      localStorage.setItem("eastport_college_offline_mode", "false");

      // Reload audit logs to keep screens instantaneous
      setAuditLogs(EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs"));

      alert(`Offline Data Sync Successful!\n- Synchronized: ${pendingSyncQueue.length} record modifications.\n- Server Status: Connected & Online.`);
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

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const stored = localStorage.getItem("eastport_college_current_user") || localStorage.getItem("dongle_scholar_current_user");
    if (stored) {
      try { return JSON.parse(stored); } catch {}
    }
    return null;
  });

  // User App Portal (System Developer Exclusive)
  const [isDirectPortalModalOpen, setIsDirectPortalModalOpen] = useState<boolean>(false);
  const [showSupportNavGuide, setShowSupportNavGuide] = useState<boolean>(false);
  const [isCmsModalOpen, setIsCmsModalOpen] = useState<boolean>(false);
  const [impersonatedSession, setImpersonatedSession] = useState<{
    originalUser: UserAccount;
    originalRole: UserRole;
    targetUser: UserAccount;
    targetRole: UserRole;
    targetIdentifier: string;
    startedAt: string;
  } | null>(() => {
    try {
      const raw = sessionStorage.getItem("eastport_impersonated_session");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleOpenGateway = () => {
      const activeIdentity = currentUser ? { ...currentUser, role: simulatedRole } : { role: simulatedRole };
      const origIdentity = impersonatedSession?.originalUser
        ? { ...impersonatedSession.originalUser, role: impersonatedSession.originalRole }
        : null;
      const allowed = isTopSystemAdmin(activeIdentity) || isTopSystemAdmin(origIdentity);
      if (!allowed) return;
      setIsDirectPortalModalOpen(true);
    };
    window.addEventListener("open_direct_user_portal_gateway", handleOpenGateway);
    return () => {
      window.removeEventListener("open_direct_user_portal_gateway", handleOpenGateway);
    };
  }, [currentUser, simulatedRole, impersonatedSession]);

  const handleAccessUserPortal = (target: AccessUserPortalTarget) => {
    // 1. Strict Top 3 System Administrators authority check (Kevin Nyabuto, Kevin Obiye, Purity Wanjiru)
    const rootAdmin = impersonatedSession ? impersonatedSession.originalUser : (currentUser || {
      id: "USR-SUPERADMIN",
      fullName: "Kevin Nyabuto",
      email: "nyabuto@eastportcollege.ac.ke",
      role: UserRole.SYSTEM_DEVELOPER,
      schoolId: profile.id || "SCH-001",
      schoolName: profile.name || "Eastport International Training College"
    });
    const rootRole = impersonatedSession ? impersonatedSession.originalRole : simulatedRole;
    const rootIdentity = { ...rootAdmin, role: rootRole };

    if (!isTopSystemAdmin(rootIdentity)) {
      alert("Unauthorized Access: The User App Portal is restricted exclusively to the Top 3 System Administrators.");
      return;
    }

    const existingUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
    const targetIdLower = (target.userId || target.userAccount?.id || "").toLowerCase();
    const targetAdmLower = (target.admissionNo || target.userAccount?.admissionNo || "").toLowerCase();
    const targetEmpLower = (target.employeeNo || target.staffId || target.userAccount?.employeeNo || target.userAccount?.staffId || "").toLowerCase();
    const targetEmailLower = (target.email || target.userAccount?.email || "").toLowerCase();

    const matchedLiveAccount = existingUsers.find((u) => {
      if (targetIdLower && String(u.id || "").toLowerCase() === targetIdLower) return true;
      if (targetAdmLower && String(u.admissionNo || "").toLowerCase() === targetAdmLower) return true;
      if (targetEmpLower && (String(u.employeeNo || "").toLowerCase() === targetEmpLower || String(u.staffId || "").toLowerCase() === targetEmpLower)) return true;
      if (targetEmailLower && String(u.email || "").toLowerCase() === targetEmailLower) return true;
      return false;
    });

    const exactStoredAccount = matchedLiveAccount || target.userAccount;
    let targetUser: UserAccount;
    let targetIdentifier = "";

    if (exactStoredAccount) {
      targetUser = { ...exactStoredAccount };
      targetIdentifier =
        targetUser.admissionNo
          ? `Adm: ${targetUser.admissionNo}`
          : targetUser.employeeNo || targetUser.staffId
          ? `Staff ID: ${targetUser.employeeNo || targetUser.staffId}`
          : `Email: ${targetUser.email}`;
    } else if (target.admissionNo || target.role === UserRole.STUDENT) {
      const st = students.find(
        s => (target.admissionNo && s.admissionNo === target.admissionNo) ||
             s.id === target.userId ||
             s.fullName.toLowerCase() === target.fullName.toLowerCase()
      );
      const adm = target.admissionNo || st?.admissionNo || "EITC/STU/001";
      targetIdentifier = `Adm: ${adm}`;
      targetUser = {
        id: st?.id || target.userId || `USR-${adm.replace(/[^a-zA-Z0-9]/g, "")}`,
        schoolId: profile.id || "SCH-001",
        schoolName: profile.name || "Eastport International Training College",
        fullName: st?.fullName || target.fullName,
        email: st?.email || `${adm.toLowerCase().replace(/[^a-z0-9]/g, "")}@eastportcollege.ac.ke`,
        role: UserRole.STUDENT,
        admissionNo: adm,
        studentId: st?.id,
        phone: st?.phone,
        photoUrl: st?.photoUrl,
        status: "Active"
      };
    } else {
      const stMember = staff.find(
        st => (target.staffId && st.staffId === target.staffId) ||
              (target.employeeNo && st.employeeNo === target.employeeNo) ||
              st.id === target.userId ||
              st.fullName.toLowerCase() === target.fullName.toLowerCase()
      );
      const sId = target.staffId || stMember?.staffId || target.employeeNo || stMember?.employeeNo || "STAFF";
      targetIdentifier = `Staff ID: ${sId}`;
      targetUser = {
        id: stMember?.id || target.userId || `USR-${sId}`,
        schoolId: profile.id || "SCH-001",
        schoolName: profile.name || "Eastport International Training College",
        fullName: stMember?.fullName || target.fullName,
        email: stMember?.email || `${sId.toLowerCase()}@eastportcollege.ac.ke`,
        role: (stMember?.role as UserRole) || target.role,
        staffId: stMember?.staffId || target.staffId,
        employeeNo: stMember?.employeeNo || target.employeeNo,
        phone: stMember?.phone,
        title: stMember?.department || String(target.role),
        financeAccess: stMember?.financeAccess,
        isReadOnly: stMember?.isReadOnly,
        status: (stMember?.status as any) || "Active"
      };
    }

    const resolvedRole = (targetUser.role as UserRole) || target.role;

    const sessionData = {
      originalUser: rootAdmin,
      originalRole: rootRole,
      targetUser,
      targetRole: resolvedRole,
      targetIdentifier,
      startedAt: new Date().toISOString()
    };

    sessionStorage.setItem("eastport_impersonated_session", JSON.stringify(sessionData));
    setImpersonatedSession(sessionData);
    setShowSupportNavGuide(false);

    setCurrentUser(targetUser);
    setSimulatedRole(resolvedRole);
    localStorage.setItem("eastport_college_current_user", JSON.stringify(targetUser));
    localStorage.setItem("eastport_college_simulated_role", resolvedRole);

    EastportCollegeDatabase.logAction(
      "User App Portal Accessed",
      rootRole,
      `System Developer ${rootAdmin.fullName} opened live User App Portal for ${targetUser.fullName} (${targetIdentifier} • Role: ${resolvedRole} • Status: ${targetUser.status || "Active"}).`,
      "Access Control"
    );

    setIsDirectPortalModalOpen(false);
    setActiveTab("dashboard");
  };

  const handleExitUserPortal = (returnTab: string = "user_portal_gateway") => {
    if (!impersonatedSession) return;
    const original = impersonatedSession.originalUser;
    const origRole = impersonatedSession.originalRole;
    const targetName = impersonatedSession.targetUser.fullName;
    const targetId = impersonatedSession.targetIdentifier;

    sessionStorage.removeItem("eastport_impersonated_session");
    setImpersonatedSession(null);
    setShowSupportNavGuide(false);

    setCurrentUser(original);
    setSimulatedRole(origRole);

    localStorage.setItem("eastport_college_current_user", JSON.stringify(original));
    localStorage.setItem("eastport_college_simulated_role", origRole);

    EastportCollegeDatabase.logAction(
      "User App Portal Exited",
      origRole,
      `System Developer ${original.fullName} exited live User App Portal of ${targetName} (${targetId}).`,
      "Access Control"
    );

    setActiveTab(returnTab);
  };

  // Enforce security boundaries on tab switches & role changes
  useEffect(() => {
    const isSystemDeveloperUser = isSystemDeveloperOnly(currentUser, simulatedRole);
    const isTopAdminUser = isTopSystemAdmin(currentUser ? { ...currentUser, role: simulatedRole } : { role: simulatedRole });

    if (activeTab === "developer_controls" && !isSystemDeveloperUser) {
      setActiveTab("dashboard");
      return;
    }

    if ((activeTab === "user_portal_gateway" || activeTab === "website_cms") && !isTopAdminUser) {
      setActiveTab("dashboard");
      return;
    }

    if (activeTab === "data_consistency" && (simulatedRole === UserRole.PRINCIPAL || simulatedRole === "Principal / Director" || simulatedRole === UserRole.ADMIN || simulatedRole === "School Admin") && !isTopAdminUser) {
      setActiveTab("dashboard");
      return;
    }

    if (isSystemDeveloperUser || (isTopAdminUser && (activeTab === "user_portal_gateway" || activeTab === "website_cms"))) {
      return;
    }
    const allowed = Array.isArray(rolePermissions?.[activeTab]) ? rolePermissions[activeTab] : [];
    if (allowed.length > 0 && !allowed.includes(simulatedRole)) {
      setActiveTab("dashboard");
    }
  }, [simulatedRole, activeTab, rolePermissions, currentUser]);

  useEffect(() => {
    const handleProfileUpdate = () => {
      const stored = localStorage.getItem("eastport_college_current_user") || localStorage.getItem("dongle_scholar_current_user");
      if (stored) {
        try { setCurrentUser(JSON.parse(stored)); } catch {}
      }
      const freshStaff = EastportCollegeDatabase.get<Staff[]>("staff");
      if (freshStaff) setStaff(freshStaff);
      const freshStudents = EastportCollegeDatabase.get<Student[]>("students");
      if (freshStudents) setStudents(freshStudents);
      const freshParents = EastportCollegeDatabase.get<Parent[]>("parents");
      if (freshParents) setParents(freshParents);
      const freshProfile = EastportCollegeDatabase.get<SchoolProfile>("profile");
      if (freshProfile) setProfile(freshProfile);
    };

    window.addEventListener("eastport_user_profile_updated", handleProfileUpdate);
    window.addEventListener("eastport_student_updated", handleProfileUpdate);
    window.addEventListener("eastport_staff_updated", handleProfileUpdate);
    window.addEventListener("eastport_parent_updated", handleProfileUpdate);
    window.addEventListener("eastport_profile_updated", handleProfileUpdate);
    window.addEventListener("storage", handleProfileUpdate);
    return () => {
      window.removeEventListener("eastport_user_profile_updated", handleProfileUpdate);
      window.removeEventListener("eastport_student_updated", handleProfileUpdate);
      window.removeEventListener("eastport_staff_updated", handleProfileUpdate);
      window.removeEventListener("eastport_parent_updated", handleProfileUpdate);
      window.removeEventListener("eastport_profile_updated", handleProfileUpdate);
      window.removeEventListener("storage", handleProfileUpdate);
    };
  }, []);

  const getSimulatedUserDetails = (role: UserRole) => {
    const profile = getUserProfile(role, currentUser);
    const code = profile.idNumber || profile.id || "";
    const initials = (profile.fullName || "User")
      .split(" ")
      .filter(Boolean)
      .map(n => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
    return {
      name: profile.fullName,
      initials: initials || "EU",
      title: profile.title || String(role),
      code: code,
      photoUrl: profile.photoUrl,
      phone: profile.phone,
      email: profile.email
    };
  };

  // Helper log callback
  const handleLogActionAndAudit = (action: string, details: string) => {
    EastportCollegeDatabase.logAction(action, `Portal ${simulatedRole}`, details, activeTab);
    // Reload audit logs to keep display instantaneous
    setAuditLogs(EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs"));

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
        localStorage.setItem("eastport_college_pending_sync_queue", JSON.stringify(updated));
        return updated;
      });
    }
  };

  // Dedicated Universal Logout Handler (Mobile viewports, Navbar, Sidebar & Modals)
  const handleLogout = () => {
    localStorage.removeItem("eastport_college_is_logged_in");
    localStorage.removeItem("dongle_scholar_is_logged_in");
    localStorage.removeItem("myshule_is_logged_in");
    localStorage.removeItem("eastport_college_current_user");
    localStorage.removeItem("dongle_scholar_current_user");
    sessionStorage.removeItem("eastport_impersonated_session");
    setImpersonatedSession(null);
    setCurrentUser(null);
    setIsLoggedIn(false);
    setProfileDropdownOpen(false);
    setUserProfileModalOpen(false);
    setMobileSidebarOpen(false);
    const isMobileApp = typeof window !== "undefined" && (/EastportMobileApp/i.test(navigator.userAgent || "") || Boolean((window as any).EastportAndroidBridge));
    if (isMobileApp) {
      navigateToCleanRoute("/portal", { replace: true });
    }
    handleLogActionAndAudit("Session Logged Out", "User signed out of institutional portal session");
  };

  // 4. Persistence Mutators (Updates component state AND triggers sync save with local drawer db)
  const syncStateAndLog = <T,>(key: string, data: T, stateSetter: React.Dispatch<React.SetStateAction<T>>) => {
    EastportCollegeDatabase.save(key, data);
    stateSetter(data);

    // =========================================================================
    // RELATIONAL PERSISTENCE & CROSS-TABLE CONSISTENCY GUARANTEE
    // Ensures all updates (numbers, fees, payments, courses, profiles) STICK permanently.
    // =========================================================================
    try {
      // 1. STUDENTS UPDATED -> Synchronize Student User Accounts & Linked Guardians
      if (key === "students") {
        const updatedStudents = data as unknown as Student[];
        const currentUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
        let usersModified = false;
        const newUsers = [...currentUsers];

        updatedStudents.forEach(st => {
          if (!st || EastportCollegeDatabase.isObsoleteMockStudent(st)) return;
          const userIdx = newUsers.findIndex(u => 
            (st.admissionNo && u.admissionNo && u.admissionNo.toLowerCase() === st.admissionNo.toLowerCase()) ||
            u.id === "usr-" + st.id ||
            u.id === st.id
          );
          if (userIdx !== -1) {
            const existing = newUsers[userIdx];
            if (
              (st.phone && existing.phone !== st.phone) ||
              (st.fullName && existing.fullName !== st.fullName) ||
              ((st as any).email && existing.email !== (st as any).email) ||
              (st.admissionNo && existing.admissionNo !== st.admissionNo) ||
              (st.photoUrl && existing.photoUrl !== st.photoUrl)
            ) {
              newUsers[userIdx] = {
                ...existing,
                phone: st.phone || existing.phone,
                fullName: st.fullName || existing.fullName,
                email: (st as any).email || existing.email,
                admissionNo: st.admissionNo || existing.admissionNo,
                photoUrl: st.photoUrl !== undefined ? st.photoUrl : existing.photoUrl,
                status: "Active"
              };
              usersModified = true;
            }
          } else {
            // Auto-provision student portal login user account as students are onboarded
            const studentEmail = (st as any).email || (st.admissionNo ? `${st.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "_")}@eastportcollege.ac.ke` : "");
            newUsers.push({
              id: `usr-${st.id}`,
              fullName: st.fullName.trim(),
              email: studentEmail,
              admissionNo: st.admissionNo,
              phone: st.phone || undefined,
              role: UserRole.STUDENT,
              schoolId: "school-1",
              schoolName: "Eastport International Training College",
              password: "1234",
              passwordHash: "1234",
              rawPasswordHint: "1234",
              mustChangePassword: true,
              isFirstLogin: true,
              status: "Active",
              createdAt: new Date().toISOString()
            });
            usersModified = true;
          }
        });

        if (usersModified) {
          EastportCollegeDatabase.save("user_accounts", newUsers);
        }
      }

      // 2. STAFF UPDATED -> Synchronize Staff User Accounts
      if (key === "staff") {
        const updatedStaff = data as unknown as Staff[];
        const currentUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
        let usersModified = false;
        const newUsers = [...currentUsers];

        updatedStaff.forEach(stf => {
          const userIdx = newUsers.findIndex(u => 
            (stf.employeeNo && u.employeeNo && u.employeeNo.toLowerCase() === stf.employeeNo.toLowerCase()) ||
            (stf.email && u.email && u.email.toLowerCase() === stf.email.toLowerCase()) ||
            u.id === "usr-stf-" + stf.id ||
            u.id === "usr-" + stf.id ||
            u.id === stf.id ||
            u.staffId === stf.id
          );
          if (userIdx !== -1) {
            const existing = newUsers[userIdx];
            if (
              (stf.phone && existing.phone !== stf.phone) ||
              (stf.fullName && existing.fullName !== stf.fullName) ||
              (stf.email && existing.email !== stf.email) ||
              (stf.employeeNo && existing.employeeNo !== stf.employeeNo) ||
              (stf.photoUrl && existing.photoUrl !== stf.photoUrl) ||
              (stf.status && existing.status !== stf.status)
            ) {
              newUsers[userIdx] = {
                ...existing,
                phone: stf.phone || existing.phone,
                fullName: stf.fullName || existing.fullName,
                email: stf.email || existing.email,
                employeeNo: stf.employeeNo || existing.employeeNo,
                tscNo: stf.tscNo || existing.tscNo,
                photoUrl: stf.photoUrl !== undefined ? stf.photoUrl : existing.photoUrl,
                status: (stf.status === "Active" || stf.status === "Inactive") ? stf.status : existing.status
              };
              usersModified = true;
            }
          } else {
            // Auto-provision portal login user account for newly added staff member
            let mappedRole: UserRole = UserRole.TEACHER;
            const rLower = (stf.role || "").toLowerCase();
            const dLower = (stf.departmentId || "").toLowerCase();
            if (rLower.includes("principal") && !rLower.includes("deputy")) mappedRole = UserRole.PRINCIPAL;
            else if (rLower.includes("deputy")) mappedRole = UserRole.DEPUTY_PRINCIPAL;
            else if (rLower.includes("dean")) mappedRole = UserRole.ACADEMIC_DEAN;
            else if (rLower.includes("bursar") || rLower.includes("accountant") || rLower.includes("cashier")) mappedRole = UserRole.ACCOUNTANT;
            else if (rLower.includes("librarian") || dLower.includes("lib")) mappedRole = UserRole.LIBRARIAN;
            else if (rLower.includes("store") || rLower.includes("inventory") || rLower.includes("procurement")) mappedRole = UserRole.STORE_MANAGER;
            else if (rLower.includes("transport") || rLower.includes("fleet") || rLower.includes("driver")) mappedRole = UserRole.TRANSPORT_MANAGER;
            else if (rLower.includes("hostel") || rLower.includes("warden") || rLower.includes("boarding")) mappedRole = UserRole.HOSTEL_WARDEN;
            else if (rLower.includes("nurse") || rLower.includes("clinic") || rLower.includes("health")) mappedRole = UserRole.NURSE;
            else if (rLower.includes("reception") || rLower.includes("front")) mappedRole = UserRole.RECEPTIONIST;
            else if (rLower.includes("security") || rLower.includes("guard")) mappedRole = UserRole.SECURITY_GUARD;
            else if (rLower.includes("marketer") || rLower.includes("marketing")) mappedRole = UserRole.MARKETER;
            else if (rLower.includes("technologist") || rLower.includes("technician") || dLower.includes("lab")) mappedRole = UserRole.STORE_MANAGER;
            else if (rLower.includes("catering") || rLower.includes("dining")) mappedRole = UserRole.HOSTEL_WARDEN;
            else if (rLower.includes("caretaker") || rLower.includes("grounds")) mappedRole = UserRole.SECURITY_GUARD;
            else if (stf.type === StaffType.TEACHING || stf.isTeachingStaff) mappedRole = UserRole.TEACHER;

            const isTeaching = !!(stf.type === StaffType.TEACHING || stf.isTeachingStaff || mappedRole === UserRole.TEACHER);
            const newAcc: UserAccount = {
              id: `USR-${stf.id}`,
              schoolId: "school-1",
              schoolName: "Eastport International College",
              fullName: stf.fullName,
              email: stf.email || `${stf.id.toLowerCase()}@eastportcollege.ac.ke`,
              phone: stf.phone || "0700000000",
              employeeNo: stf.employeeNo || `EMP-${stf.id}`,
              role: mappedRole,
              staffId: stf.id,
              isTeachingFaculty: isTeaching,
              secondaryRoles: (stf.secondaryRoles as any) || (isTeaching ? [UserRole.TEACHER] : []),
              password: "1234",
              passwordHash: "1234",
              rawPasswordHint: "1234",
              status: stf.status === "Inactive" ? "Inactive" : "Active",
              createdAt: new Date().toISOString().split("T")[0],
              isPhoneVerified: true,
              mustChangePassword: false,
              isFirstLogin: false
            };
            newUsers.push(newAcc);
            usersModified = true;
          }
        });

        if (usersModified) {
          EastportCollegeDatabase.save("user_accounts", newUsers);
        }
      }

      // 3. PARENTS UPDATED -> Synchronize Parent User Accounts
      if (key === "parents") {
        const updatedParents = data as unknown as Parent[];
        const currentUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
        let usersModified = false;
        const newUsers = [...currentUsers];

        updatedParents.forEach(p => {
          const userIdx = newUsers.findIndex(u => 
            u.id === "usr-par-" + p.id ||
            u.id === "usr-" + p.id ||
            (p.phone && u.phone && u.phone.replace(/[^0-9]/g, "") === p.phone.replace(/[^0-9]/g, "")) ||
            (p.email && u.email && u.email.toLowerCase() === p.email.toLowerCase())
          );
          if (userIdx !== -1) {
            const existing = newUsers[userIdx];
            if (
              (p.phone && existing.phone !== p.phone) ||
              (p.fullName && existing.fullName !== p.fullName) ||
              (p.email && existing.email !== p.email)
            ) {
              newUsers[userIdx] = {
                ...existing,
                phone: p.phone || existing.phone,
                fullName: p.fullName || existing.fullName,
                email: p.email || existing.email
              };
              usersModified = true;
            }
          }
        });

        if (usersModified) {
          EastportCollegeDatabase.save("user_accounts", newUsers);
        }
      }

      // 4. FEE RECEIPTS UPDATED -> Reconcile Fee Bills & Student Balances
      if (key === "fee_receipts") {
        const updatedReceipts = data as unknown as FeeReceipt[];
        const studentPaidMap = new Map<string, number>();
        const billPaidMap = new Map<string, number>();

        updatedReceipts.forEach(r => {
          if (!r.isReversed && r.studentId) {
            const cur = studentPaidMap.get(r.studentId) || 0;
            const amt = Number(r.amountPaid) || 0;
            studentPaidMap.set(r.studentId, cur + amt);
            if (r.billId) {
              const bCur = billPaidMap.get(r.billId) || 0;
              billPaidMap.set(r.billId, bCur + amt);
            }
          }
        });

        const curBills = EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills") || [];
        let billsChanged = false;

        // Group bills by student for chronological fallback allocation if bills lack explicit billId
        const studentBillsMap = new Map<string, StudentFeeBill[]>();
        curBills.forEach(b => {
          const list = studentBillsMap.get(b.studentId) || [];
          list.push(b);
          studentBillsMap.set(b.studentId, list);
        });

        const newBills = curBills.map(b => {
          const explicitPaid = billPaidMap.get(b.id);
          let paid = 0;
          if (explicitPaid !== undefined) {
            paid = explicitPaid;
          } else {
            // Allocate chronologically from student's total pool
            const sBills = studentBillsMap.get(b.studentId) || [];
            if (sBills.length <= 1) {
              paid = studentPaidMap.get(b.studentId) || 0;
            } else {
              let remaining = studentPaidMap.get(b.studentId) || 0;
              for (const prevBill of sBills) {
                const prevNet = Math.max(0, Number(prevBill.totalAmount || prevBill.totalBilled || 0) - (Number(prevBill.discount) || 0));
                if (prevBill.id === b.id) {
                  paid = Math.min(prevNet, Math.max(0, remaining));
                  break;
                }
                const prevAlloc = Math.min(prevNet, Math.max(0, remaining));
                remaining -= prevAlloc;
              }
            }
          }

          const total = Number(b.totalAmount || b.totalBilled || 0);
          const bal = Math.max(0, total - (Number(b.discount) || 0) - paid);
          const status: "PAID" | "PARTIAL" | "UNPAID" = bal <= 0 ? "PAID" : (paid > 0 ? "PARTIAL" : "UNPAID");
          if (b.paidAmount !== paid || b.balance !== bal || b.status !== status) {
            billsChanged = true;
            return { ...b, paidAmount: paid, balance: bal, status: status };
          }
          return b;
        });

        if (billsChanged) {
          EastportCollegeDatabase.save("fee_bills", newBills);
          setFeeBills(newBills);
        }

        const curStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
        let studentsChanged = false;
        const newStudents = curStudents.map(st => {
          const paid = studentPaidMap.get(st.id) || 0;
          const sBills = newBills.filter(b => b.studentId === st.id);
          const totalBilled = sBills.length > 0
            ? sBills.reduce((sum, b) => sum + (Number(b.totalAmount || b.totalBilled || 0) - (Number(b.discount) || 0) - (Number(b.scholarship) || 0)), 0)
            : (st.totalFeesCharged || 0);
          const bal = Math.max(0, totalBilled - paid);
          const standing: "Paid" | "Partial" | "Unpaid" = bal <= 0 ? "Paid" : (paid > 0 ? "Partial" : "Unpaid");
          const debarred = bal > 5000;
          if (st.totalFeesCharged !== totalBilled || st.totalPaid !== paid || st.balance !== bal || st.feeStanding !== standing || st.isExamDebarred !== debarred) {
            studentsChanged = true;
            return { ...st, totalFeesCharged: totalBilled, totalPaid: paid, balance: bal, feeStanding: standing, isExamDebarred: debarred };
          }
          return st;
        });

        if (studentsChanged) {
          EastportCollegeDatabase.save("students", newStudents);
          setStudents(newStudents);
        }
      }

      // 5. FEE BILLS UPDATED -> Reconcile Students Table
      if (key === "fee_bills") {
        const updatedBills = data as unknown as StudentFeeBill[];
        const curStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
        let studentsChanged = false;
        const newStudents = curStudents.map(st => {
          const sBills = updatedBills.filter(b => b.studentId === st.id);
          if (sBills.length > 0) {
            const totalBilled = sBills.reduce((sum, b) => sum + (Number(b.totalAmount || b.totalBilled || 0) - (Number(b.discount) || 0) - (Number(b.scholarship) || 0)), 0);
            const paid = sBills.reduce((sum, b) => sum + Number(b.paidAmount || 0), 0);
            const bal = Math.max(0, totalBilled - paid);
            const standing: "Paid" | "Partial" | "Unpaid" = bal <= 0 ? "Paid" : (paid > 0 ? "Partial" : "Unpaid");
            const debarred = bal > 5000;
            if (st.totalFeesCharged !== totalBilled || st.totalPaid !== paid || st.balance !== bal || st.feeStanding !== standing || st.isExamDebarred !== debarred) {
              studentsChanged = true;
              return { ...st, totalFeesCharged: totalBilled, totalPaid: paid, balance: bal, feeStanding: standing, isExamDebarred: debarred };
            }
          }
          return st;
        });

        if (studentsChanged) {
          EastportCollegeDatabase.save("students", newStudents);
          setStudents(newStudents);
        }
      }

      // 6. SCHOOL PROFILE UPDATED -> Direct localStorage Mirroring & Real-Time Sync Event
      if (key === "profile") {
        const newProf = data as unknown as SchoolProfile;
        if (typeof window !== "undefined" && window.localStorage) {
          localStorage.setItem("eastport_college_profile", JSON.stringify(newProf));
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("eastport_profile_updated", { detail: newProf }));
        }
      }
    } catch (err) {
      console.warn("[syncStateAndLog] Cascade sync error:", err);
    }

    if (isOffline) {
      const getHumanLabelForKey = (k: string): string => {
        const mapping: Record<string, string> = {
          students: "Student Directory",
          parents: "Parent Records",
          staff: "Staff Registry",
          applicants: "Admissions Pipeline",
          classes: "Programs & Study Modes",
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
        localStorage.setItem("eastport_college_pending_sync_queue", JSON.stringify(updated));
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
      case "timetabling": return "Timetables";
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
      case "timetabling": return "Timetables";
      case "attendance": return "Student Class & Unit Rollbook";
      case "admin_attendance": return "Campus Biometric Gate Attendance";
      case "exam_access_cards": return "Examination Access ID Cards";
      case "exams": return "Exams & Results";
      case "classes": return "Programs & Study Modes Layout";
      case "fees": return "Collected Fees Ledger";
      case "finance_ledger": return "Fees & Finance";
      case "procurement": return "Procurement & Supply Chain";
      case "expenses": return "Budget & Expenses";
      case "events": return "School Events Calendar";
      case "settings": return "System Settings";
      case "sms_otp": return "SMS OTP & 2FA Gateways";
      case "website_cms": return "Public Website Media & Copy CMS";
      default: {
        const cleanTab = activeTab.replace(/_/g, " ");
        return cleanTab.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
  };

  // Clean URL Route state (backed by History API; legacy #/... URLs auto-normalize with zero breakage)
  const [routePath, setRoutePath] = useState<string>(() => {
    normalizeLegacyHashUrl();
    return getCurrentRoutePath();
  });

  useEffect(() => {
    normalizeLegacyHashUrl();
    const handleRouteSync = () => {
      normalizeLegacyHashUrl();
      const nextPath = getCurrentRoutePath();
      const nextQuery = getCurrentRouteQuery();
      if (nextQuery.tab) {
        setActiveTab(nextQuery.tab);
      } else if (nextPath.toLowerCase() === "/academics" || nextPath.toLowerCase().startsWith("/academics/")) {
        setActiveTab("academics");
      }
      setRoutePath(nextPath);
    };
    const handleStorageChange = (e?: any) => {
      // Reload states from database if updated elsewhere (like in a child tab or online portal)
      const evKey = e?.key;
      if (
        !evKey ||
        evKey.includes("applicants") ||
        evKey.includes("inquiries") ||
        evKey.includes("leads") ||
        evKey.includes("audit_logs") ||
        evKey.includes("exam_marks")
      ) {
        setApplicants(EastportCollegeDatabase.get<Applicant[]>("applicants"));
        setExamMarks(EastportCollegeDatabase.get<ExamMark[]>("exam_marks"));
        setAuditLogs(EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs"));
      }
      if (!evKey || evKey.includes("profile")) {
        const freshProfile = EastportCollegeDatabase.get<SchoolProfile>("profile");
        if (freshProfile) setProfile(freshProfile);
      }
    };

    const handleProfileCustomEvent = (e: any) => {
      if (e?.detail) {
        setProfile(e.detail);
      } else {
        const freshProfile = EastportCollegeDatabase.get<SchoolProfile>("profile");
        if (freshProfile) setProfile(freshProfile);
      }
    };

    window.addEventListener("popstate", handleRouteSync);
    window.addEventListener("hashchange", handleRouteSync);
    window.addEventListener(ROUTE_CHANGE_EVENT, handleRouteSync);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("admissions_application_submitted", handleStorageChange);
    window.addEventListener("eastport_profile_updated", handleProfileCustomEvent);
    return () => {
      window.removeEventListener("popstate", handleRouteSync);
      window.removeEventListener("hashchange", handleRouteSync);
      window.removeEventListener(ROUTE_CHANGE_EVENT, handleRouteSync);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("admissions_application_submitted", handleStorageChange);
      window.removeEventListener("eastport_profile_updated", handleProfileCustomEvent);
    };
  }, []);

  // Detect official Eastport Android APK WebView — the mobile app strictly opens the ERP Login Portal directly
  const isMobileApkApp =
    typeof window !== "undefined" &&
    (/EastportMobileApp/i.test(navigator.userAgent || "") ||
      Boolean((window as any).EastportAndroidBridge));

  const resolvedRoute = resolveAppRouteKind(routePath, isLoggedIn, isMobileApkApp);

  if (resolvedRoute === "transcript") {
    const params = getCurrentRouteQuery();
    const rcProfile = EastportCollegeDatabase.get<any>("profile") || {};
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
        <TranscriptStandalonePage
          studentId={params.studentId || ""}
          examId={params.examId || ""}
        />
      </>
    );
  }

  if (resolvedRoute === "marks_audit") {
    const params = getCurrentRouteQuery();
    const auditProfile = EastportCollegeDatabase.get<any>("profile") || {};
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

  if (resolvedRoute === "apply") {
    const params = getCurrentRouteQuery();
    return (
      <PublicOnlineApplicationPortal
        initialCourseId={params.courseId}
        onClose={() => {
          navigateToCleanRoute("/");
        }}
      />
    );
  }

  if (resolvedRoute === "website") {
    return (
      <ErrorBoundary title="Public Institutional Website" onReset={() => { navigateToCleanRoute("/"); window.location.reload(); }}>
        <PublicWebsiteView
          onOpenPortalLogin={() => {
            navigateToCleanRoute("/portal");
          }}
          onOpenApplication={(courseId) => {
            navigateToCleanRoute(courseId ? `/apply?courseId=${encodeURIComponent(courseId)}` : "/apply");
          }}
          currentUser={currentUser}
          role={simulatedRole}
        />
      </ErrorBoundary>
    );
  }

  if (!isLoggedIn) {
    return (
      <ErrorBoundary title="College Portal Authentication" onReset={() => window.location.reload()}>
        <LoginView
          profile={profile}
          students={students}
          staff={staff}
          parents={parents}
          onUpdateStudents={(v) => syncStateAndLog("students", v, setStudents)}
          onUpdateParents={(v) => syncStateAndLog("parents", v, setParents)}
          onLogin={(schoolId, role, userEmail, userName, userAccount) => {
          setSimulatedRole(role);
          if (userAccount) {
            setCurrentUser(userAccount);
            localStorage.setItem("eastport_college_current_user", JSON.stringify(userAccount));
          } else {
            const allUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || INITIAL_USER_ACCOUNTS;
            const matched = allUsers.find(u => u.role === role);
            if (matched) {
              setCurrentUser(matched);
              localStorage.setItem("eastport_college_current_user", JSON.stringify(matched));
            } else {
              setCurrentUser(null);
              localStorage.removeItem("eastport_college_current_user");
            }
          }
          localStorage.setItem("eastport_college_is_logged_in", "true");
          setIsLoggedIn(true);
          if (resolveAppRouteKind(getCurrentRoutePath(), true, isMobileApkApp) === "website") {
            navigateToCleanRoute("/portal", { replace: true });
          }
          
          if (role !== UserRole.SUPER_ADMIN && role !== UserRole.ADMIN) {
            setActiveTab("dashboard");
          }
          
          EastportCollegeDatabase.logAction("User Signed In", role, `Successfully logged into school workspace as ${userName || userEmail || role}`, "Authentication");
        }}
      />
      </ErrorBoundary>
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
      {(() => {
        const activeUserDetails = getSimulatedUserDetails(simulatedRole);
        return (
          <Sidebar
            currentTab={activeTab}
            onTabChange={(tabId) => {
              setActiveTab(tabId);
              handleLogActionAndAudit("Navigation Change", `Navigated into module: [${tabId}]`);
            }}
            role={simulatedRole}
            rolePermissions={rolePermissions}
            disabledModules={disabledModules}
            mobileOpen={mobileSidebarOpen}
            onMobileClose={() => setMobileSidebarOpen(false)}
            schoolName={profile.name}
            userName={activeUserDetails.name}
            userCode={activeUserDetails.code}
            userTitle={activeUserDetails.title}
            userPhotoUrl={getProfilePhotoUrl(activeUserDetails.name, undefined, simulatedRole, activeUserDetails.photoUrl || currentUser?.photoUrl)}
            onOpenProfile={() => {
              setMobileSidebarOpen(false);
              setUserProfileModalOpen(true);
              handleLogActionAndAudit("Profile View", "Opened user profile modal from sidebar user card");
            }}
            onLogout={handleLogout}
          />
        );
      })()}

      {/* Main Panel space */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top 3 System Administrators User App Portal - Active Navigation Support Banner */}
        {impersonatedSession && isTopSystemAdmin({ ...impersonatedSession.originalUser, role: impersonatedSession.originalRole }) && (() => {
          const targetAcc = impersonatedSession.targetUser;
          const visibleMods = getVisibleModulesForUser(targetAcc, rolePermissions, disabledModules);
          const isFirstLoginPending = targetAcc.isFirstLogin !== false;
          return (
            <aside
              aria-label="User App Portal Active Session"
              className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 md:px-6 py-2.5 shadow-md border-b-2 border-indigo-500/70 flex flex-col gap-2 text-xs z-50 shrink-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2.5 py-0.5 rounded-full font-mono font-black text-[10px] tracking-wider uppercase flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    User App Portal (Top 3 Admin Support View)
                  </span>
                  <span className="text-slate-200 font-medium">
                    Viewing as: <strong className="text-white font-bold underline">{targetAcc.fullName}</strong>
                    {" "}(<span className="font-mono text-amber-300">{impersonatedSession.targetIdentifier}</span> • Role: <span className="font-bold text-white">{impersonatedSession.targetRole}</span>)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
                    Status: {targetAcc.status || "Active"}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-amber-300">
                    {isFirstLoginPending ? "First-Login Default" : "Custom Password Set"}
                  </span>
                  {targetAcc.isReadOnly && (
                    <span className="px-2 py-0.5 rounded bg-purple-900/70 border border-purple-500/50 text-[10px] font-mono text-purple-200">
                      Read-Only Account
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-indigo-900/70 border border-indigo-500/50 text-[10px] font-mono text-indigo-200">
                    Screen: {activeTab.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowSupportNavGuide((prev) => !prev)}
                    className="px-2.5 py-1 bg-indigo-900/80 hover:bg-indigo-800 text-indigo-100 rounded-lg text-xs font-bold transition-all border border-indigo-500/50 cursor-pointer flex items-center gap-1"
                    title="Inspect every menu visible to this user and jump directly to guide them"
                  >
                    <span>{showSupportNavGuide ? "Hide Nav Guide" : `Nav Guide (${visibleMods.length})`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDirectPortalModalOpen(true)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition-all border border-slate-600 cursor-pointer flex items-center gap-1"
                    title="Switch to another user's live app portal"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Switch User</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExitUserPortal("user_portal_gateway")}
                    className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-lg text-xs shadow transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                  >
                    <span>↩ Exit to User App Portal</span>
                  </button>
                </div>
              </div>

              {showSupportNavGuide && (
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                    Visible User Menus:
                  </span>
                  {visibleMods.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveTab(mod.id)}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-all cursor-pointer ${
                        activeTab === mod.id
                          ? "bg-amber-400 text-slate-950 border-amber-300"
                          : "bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700"
                      }`}
                    >
                      {mod.label}
                    </button>
                  ))}
                </div>
              )}
            </aside>
          );
        })()}

        {/* Top Navbar matching Eastport College design */}
        <header id="top-navbar" className="py-2.5 sm:py-3 md:py-4 border-b border-slate-200 bg-white px-3 sm:px-6 md:px-8 flex items-center justify-between shrink-0 shadow-2xs font-sans">
          
          {/* Left part: Title, Crest and Hamburger menu */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Hamburger menu button for mobile screens */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-100 text-slate-700 rounded-xl transition-all border border-slate-200/80 shadow-3xs cursor-pointer shrink-0 touch-press active:scale-95"
              aria-label="Open sidebar menu"
            >
              <Menu className="w-5 h-5 text-slate-700" />
            </button>

            {/* Mobile Eastport Crest Emblem Badge */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-900 border border-amber-500/60 p-0.5 shrink-0 md:hidden flex items-center justify-center overflow-hidden shadow-xs">
              <img
                src="/eastport_sidebar_logo.png"
                alt="Eastport"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex flex-col min-w-0">
              <span className="text-base sm:text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight font-serif truncate max-w-[170px] xs:max-w-[240px] sm:max-w-none">
                {getHeaderTitle()}
              </span>
              <span className="text-[9px] text-amber-600 font-extrabold uppercase tracking-wider block md:hidden truncate">
                Eastport Campus Portal
              </span>
            </div>
          </div>

          {/* Right part: Mobile Quick Action Cluster (< md) */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
            {/* Mobile ERP Screen View Switcher */}
            <button
              type="button"
              onClick={() => setIsScreenViewModalOpen(true)}
              className="p-2 text-indigo-700 hover:text-indigo-950 hover:bg-indigo-50 rounded-xl transition-all border border-indigo-200 shadow-3xs cursor-pointer touch-press active:scale-95"
              title="ERP Multi-Device Screen Viewport Simulator"
              aria-label="Screen Viewport Simulator"
            >
              <Monitor className="w-4 h-4 text-indigo-600" />
            </button>

            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-slate-200/80 shadow-3xs cursor-pointer touch-press active:scale-95"
              title="Search school modules (⌘K)"
              aria-label="Search"
            >
              <Search className="w-4 h-4 text-slate-600" />
            </button>

            {/* Mobile Notification Bell */}
            {(() => {
              const currentRoleNotifs = getRoleNotifications(simulatedRole, dms);
              const unreadNotifCount = currentRoleNotifs.filter(n => !readNotificationIds.includes(n.id)).length;
              const hasHighPriority = currentRoleNotifs.some(n => n.priority === "high" && !readNotificationIds.includes(n.id));

              return (
                <div className="relative">
                  <NotificationBellButton
                    isOpen={notificationsOpen}
                    unreadCount={unreadNotifCount}
                    hasHighPriority={hasHighPriority}
                    simulatedRole={simulatedRole}
                    onClick={() => {
                      setNotificationsOpen(!notificationsOpen);
                      if (!notificationsOpen) {
                        handleLogActionAndAudit("Notifications Checked", `Opened notifications popover for role ${simulatedRole}`);
                      }
                    }}
                  />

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

            {/* Mobile Profile Avatar Button (Opens User Profile Dossier) */}
            {(() => {
              const { name: currentSimName, photoUrl: currentSimPhoto } = getSimulatedUserDetails(simulatedRole);
              return (
                <button
                  type="button"
                  onClick={() => {
                    setUserProfileModalOpen(true);
                    handleLogActionAndAudit("Profile View", "Opened user profile modal from mobile header avatar");
                  }}
                  title="View Profile Dossier"
                  className="w-8 h-8 rounded-full bg-slate-800 text-white overflow-hidden shadow-xs border border-slate-300 touch-press active:scale-95 shrink-0 ml-0.5 cursor-pointer"
                  aria-label="View Profile Dossier"
                >
                  <img
                    src={getProfilePhotoUrl(currentSimName, undefined, simulatedRole, currentSimPhoto || currentUser?.photoUrl)}
                    alt={currentSimName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })()}
          </div>

          {/* Right part: Desktop Cluster (>= md) */}
          <div className="hidden md:flex flex-col items-end gap-1.5 shrink-0">
            {/* Date-subtitle straight above the online status and search bar */}
            <span className="text-[10px] md:text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 select-none mb-0.5 md:mr-1">
              <Calendar className="w-3 h-3 text-indigo-600 shrink-0" />
              <span>
                {new Date().toLocaleDateString("en-KE", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} • Chai Plaza Campus
              </span>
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

            {/* Public College Website Link Button (hidden inside Eastport Mobile APK) */}
            {!isMobileApkApp && (
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem("eastport_view_mode");
                  navigateToCleanRoute("/");
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-all border border-slate-200 cursor-pointer shadow-3xs shrink-0"
                title="Visit Public College Website & 253 Accredited Courses"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden sm:inline">College Website</span>
              </button>
            )}

            {/* Top 3 System Administrators Quick Access: User App Portal */}
            {isTopSystemAdmin(currentUser ? { ...currentUser, role: simulatedRole } : { role: simulatedRole }) && (
              <button
                type="button"
                onClick={() => setActiveTab("user_portal_gateway")}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all border border-slate-700 cursor-pointer shadow-3xs shrink-0"
                title="Open User App Portal (Top 3 System Admins Only) to view any user account as-is"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden lg:inline">User App Portal</span>
              </button>
            )}

            {/* ERP Multi-Device Screen Viewport Simulator Trigger */}
            <button
              type="button"
              onClick={() => setIsScreenViewModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-bold transition-all border border-indigo-200 cursor-pointer shadow-3xs shrink-0"
              title="Inspect & Test ERP in Mobile (375px), Tablet (768px), Laptop (1280px), and Desktop (1440px) Viewports"
            >
              <Monitor className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden lg:inline">Screen View</span>
            </button>

            {/* Quick Action Notification & User Profile buttons matching layout */}
            <div className="flex items-center gap-2">
              
              {/* Redesigned Notification Bell Button with live badge & popover */}
              {(() => {
                const currentRoleNotifs = getRoleNotifications(simulatedRole, dms);
                const unreadNotifCount = currentRoleNotifs.filter(n => !readNotificationIds.includes(n.id)).length;
                const hasHighPriority = currentRoleNotifs.some(n => n.priority === "high" && !readNotificationIds.includes(n.id));

                return (
                  <div className="relative">
                    <NotificationBellButton
                      isOpen={notificationsOpen}
                      unreadCount={unreadNotifCount}
                      hasHighPriority={hasHighPriority}
                      simulatedRole={simulatedRole}
                      onClick={() => {
                        setNotificationsOpen(!notificationsOpen);
                        if (!notificationsOpen) {
                          handleLogActionAndAudit("Notifications Checked", `Opened notifications popover for role ${simulatedRole}`);
                        }
                      }}
                    />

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
              const { name: currentSimName, initials: currentSimInitials, title: currentSimTitle, photoUrl: currentSimPhoto } = getSimulatedUserDetails(simulatedRole);
              const getRoleTheme = (role: UserRole | string) => {
                switch (role) {
                  case UserRole.NURSE:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-emerald-500" };
                  case UserRole.TRANSPORT_MANAGER:
                    return { textColor: "text-slate-700", borderFocus: "focus:border-emerald-500" };
                  case UserRole.SUPER_ADMIN:
                    return { textColor: "text-slate-800", borderFocus: "focus:border-slate-800" };
                  case UserRole.SYSTEM_DEVELOPER:
                    return { textColor: "text-emerald-700", borderFocus: "focus:border-emerald-600" };
                  case UserRole.ADMIN:
                  case UserRole.PRINCIPAL:
                  case UserRole.DEPUTY_PRINCIPAL:
                    return { textColor: "text-amber-800", borderFocus: "focus:border-amber-600" };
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
                        src={getProfilePhotoUrl(currentSimName, undefined, simulatedRole, currentSimPhoto || currentUser?.photoUrl)}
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

                  {/* Top Navbar Direct Sign Out / Log Out Button (Desktop only) */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sign Out / Log Out"
                    className="hidden md:flex p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200/80 transition-all items-center justify-center shrink-0 shadow-3xs cursor-pointer ml-1"
                    aria-label="Sign Out"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                  </button>

                </div>
              );
            })()}

          </div>

        </div>
      </header>

        {/* Content canvas with desktop-first fluid alignment and bottom nav clearance on mobile */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-3 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto space-y-6">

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
                  const isSystemDeveloperUser = isSystemDeveloperOnly(currentUser, simulatedRole);
                  const isTopAdminUser = isTopSystemAdmin(currentUser ? { ...currentUser, role: simulatedRole } : { role: simulatedRole });

                  if (destinationId === "developer_controls" && !isSystemDeveloperUser) {
                    alert("Access Restricted: 'Developer Controls & Feature Flags' is restricted exclusively to the System Developer.");
                    return;
                  }

                  if ((destinationId === "user_portal_gateway" || destinationId === "website_cms") && !isTopAdminUser) {
                    alert("Access Restricted: This module is restricted exclusively to the Top 3 System Administrators.");
                    return;
                  }

                  if (destinationId === "data_consistency" && (simulatedRole === UserRole.PRINCIPAL || simulatedRole === "Principal / Director" || simulatedRole === UserRole.ADMIN || simulatedRole === "School Admin")) {
                    alert("Access Restricted: 'Data Consistency Hub' contains raw database repair routines and is not accessible to School Director / Principal or School Admin.");
                    return;
                  }

                  if (isSystemDeveloperUser) {
                    setActiveTab(destinationId);
                    return;
                  }
                  const allowedRoles = Array.isArray(rolePermissions?.[destinationId]) ? rolePermissions[destinationId] : [];
                  if (allowedRoles.length > 0 && !allowedRoles.includes(simulatedRole)) {
                    alert(`Access Restricted: The '${simulatedRole}' role does not have security permissions to access the '${destinationId.replace(/_/g, " ")}' module.`);
                    return;
                  }
                  setActiveTab(destinationId);
                }}
                onUpdateFeeBills={(v) => syncStateAndLog("fee_bills", v, setFeeBills)}
                onUpdateFeeReceipts={(v) => syncStateAndLog("fee_receipts", v, setFeeReceipts)}
                events={events}
                onUpdateEvents={(v) => syncStateAndLog("events", v, setEvents)}
                role={simulatedRole}
                currentUser={currentUser}
              />
            )}

            {/* 2. Highlight Timetabling subsystem & Auto-Scheduler */}
            {(activeTab === "timetabling" || activeTab === "auto_scheduler" || activeTab === "auto-scheduler") && (
              <TimetablingView
                role={simulatedRole}
                currentUser={currentUser}
                students={students}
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
                onSaveRooms={(v) => syncStateAndLog("rooms", v, setRooms)}
                onSaveSubstitutes={(v) => syncStateAndLog("substitute_lessons", v, setSubstitutes)}
                onSaveWorkloads={(v) => syncStateAndLog("teacher_workload", v, setWorkloads)}
                logAction={(action, details) => handleLogActionAndAudit(action, details)}
              />
            )}

            {/* 3. Dedicated TVETA Graduation Posting, Official Lists & Alumni Clearance Hub */}
            {(activeTab === "alumni" || activeTab === "clearance" || activeTab === "graduation") && (
              <AlumniClearanceView
                role={simulatedRole}
                currentUser={currentUser}
                students={students}
                staff={staff}
                schoolName={profile?.name || "Eastport International Training College"}
                logAction={(action, details) => handleLogActionAndAudit(action, details)}
                onSwitchTab={(tabId) => setActiveTab(tabId)}
                onUpdateStudents={(v) => syncStateAndLog("students", v, setStudents)}
                onPostAnnouncement={(title, content) => {
                  const newNotice: Announcement = {
                    id: `ANN-GRAD-${Date.now()}`,
                    title,
                    content,
                    recipientType: "All",
                    author: currentUser?.fullName || simulatedRole || "Academic Registrar",
                    date: new Date().toISOString().split("T")[0]
                  };
                  syncStateAndLog("announcements", [newNotice, ...announcements], setAnnouncements);
                }}
              />
            )}

            {/* 4. Aggregated Views for remaining modules */}
            {activeTab !== "dashboard" && activeTab !== "timetabling" && activeTab !== "auto_scheduler" && activeTab !== "auto-scheduler" && activeTab !== "alumni" && activeTab !== "clearance" && activeTab !== "graduation" && (
              <ModuleViewsController
                currentTab={activeTab}
                currentUser={currentUser}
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
                events={events}
                eventParticipants={eventParticipants}
                timetablePeriods={periods}
                timetableDays={days}
                timetableEntries={entries}
                activeStudentId={students.find(s => s.admissionNo === currentUser?.admissionNo || s.id === currentUser?.id)?.id || ""}
                activeParentLinkedStudentIds={(parents.find(p => p.id === currentUser?.id || p.phone === currentUser?.phone))?.linkedStudentIds || []}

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
                disabledModules={disabledModules}
                disabledSubmodules={disabledSubmodules}
                moduleDisableReasons={moduleDisableReasons}
                onToggleModule={handleToggleModule}
                onToggleSubmodule={handleToggleSubmodule}
                onUpdateDisableReason={handleUpdateDisableReason}
                onSwitchRole={(r) => setSimulatedRole(r)}
                onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
                onAccessUserPortal={handleAccessUserPortal}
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
                currentUser={currentUser}
                students={students}
                staff={staff}
                parents={parents}
                classes={classes}
                streams={streams}
              />
            )}

            {/* User Profile Modal */}
            <ErrorBoundary title="User Profile Dossier" onReset={() => setUserProfileModalOpen(false)}>
              <UserProfileModal
                isOpen={userProfileModalOpen}
                onClose={() => setUserProfileModalOpen(false)}
                onLogout={handleLogout}
                role={simulatedRole}
                schoolName={profile?.name || "Eastport International Training College"}
                staffMembers={staff}
                studentsList={students}
                auditLogs={auditLogs}
              />
            </ErrorBoundary>

            {/* Supabase & Execution Mode VPS Production Modal */}
            <SupabaseConnectModal
              isOpen={isSupabaseModalOpen}
              onClose={() => {
                setIsSupabaseModalOpen(false);
                refreshExecMode();
              }}
              onModeChange={refreshExecMode}
            />

            {/* Top 3 System Administrators User App Portal Switcher Modal */}
            {(isTopSystemAdmin(currentUser ? { ...currentUser, role: simulatedRole } : { role: simulatedRole }) ||
              isTopSystemAdmin(impersonatedSession?.originalUser ? { ...impersonatedSession.originalUser, role: impersonatedSession.originalRole } : null)) && (
              <DirectUserPortalAccessModal
                isOpen={isDirectPortalModalOpen}
                onClose={() => setIsDirectPortalModalOpen(false)}
                students={students}
                staff={staff}
                rolePermissions={rolePermissions}
                disabledModules={disabledModules}
                onSelectUser={handleAccessUserPortal}
                currentAdminName={impersonatedSession ? impersonatedSession.originalUser.fullName : (currentUser?.fullName || "System Administrator")}
                currentAdminRole={impersonatedSession ? impersonatedSession.originalRole : String(simulatedRole)}
              />
            )}

            {/* Top 3 Administrators Website Photo & Copy CMS Modal */}
            {(isTopSystemAdmin(currentUser) || isTopSystemAdmin(impersonatedSession?.originalUser)) && (
              <WebsiteCmsModal
                isOpen={isCmsModalOpen}
                onClose={() => setIsCmsModalOpen(false)}
                currentUserRole={simulatedRole}
                currentUserName={impersonatedSession ? impersonatedSession.originalUser.fullName : (currentUser?.fullName || "Administrator")}
              />
            )}

            {/* Interactive Multi-Device ERP Screen Viewport Simulator Modal */}
            <ErpScreenViewModal
              isOpen={isScreenViewModalOpen}
              onClose={() => setIsScreenViewModalOpen(false)}
              currentTab={activeTab}
            />

          </div>
        </main>
      </div>

      {/* Dynamic Native-App-Style Mobile Bottom Navigation Bar (< md) */}
      <MobileBottomNav
        currentTab={activeTab}
        onTabChange={(tabId) => {
          setActiveTab(tabId);
          handleLogActionAndAudit("Mobile Navigation", `Switched to module: [${tabId}]`);
        }}
        role={simulatedRole}
        onOpenMenu={() => setMobileSidebarOpen(true)}
        unreadNotificationsCount={getRoleNotifications(simulatedRole, dms).filter(n => !readNotificationIds.includes(n.id)).length}
      />

      {/* Live Real-time System Popups / Notification Toasts */}
      <aside aria-label="System Notifications" className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {liveToasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 sm:p-4 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-300 animate-slideUp flex items-start gap-3 bg-white/95 text-slate-800 ${
              toast.type === "success"
                ? "border-emerald-300 ring-1 ring-emerald-400/30"
                : toast.type === "warning"
                ? "border-amber-300 ring-1 ring-amber-400/30"
                : toast.type === "error"
                ? "border-rose-300 ring-1 ring-rose-400/30"
                : "border-[#1b2a6b]/30 ring-1 ring-[#1b2a6b]/20"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === "success" ? (
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              ) : toast.type === "warning" ? (
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <AlertCircle className="w-4 h-4" />
                </div>
              ) : toast.type === "error" ? (
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#1b2a6b] flex items-center justify-center font-bold">
                  <Info className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-xs text-slate-900 block truncate">{toast.title}</span>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">{toast.time}</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-normal">{toast.message}</p>
              {toast.targetTab && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(toast.targetTab!);
                    setLiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#1b2a6b] hover:text-[#00a2e8] transition-colors mt-1 cursor-pointer"
                >
                  <span>{toast.actionText || "View Module"}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLiveToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </aside>
    </div>
  );
}

interface SearchPopupProps {
  onClose: () => void;
  onNavigate: (tabId: string) => void;
  currentRole: string;
  currentUser?: any;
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
  currentUser,
  students,
  staff,
  parents,
  classes,
  streams
}: SearchPopupProps) {
  const role = currentRole;
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedProfile, setSelectedProfile] = useState<SearchResultItem | null>(null);

  // Active User Scoping for Search
  const activeStudentObj = students.find(s => s.admissionNo === currentUser?.admissionNo || s.id === currentUser?.id || s.email === currentUser?.email);
  const activeParentObj = parents.find(p => p.id === currentUser?.id || p.phone === currentUser?.phone || p.email === currentUser?.email);

  // Map students to unified search results (Scope Enforced)
  const scopedStudents = role === UserRole.STUDENT
    ? students.filter(st => st.id === activeStudentObj?.id)
    : role === UserRole.PARENT
    ? students.filter(st => (activeParentObj?.linkedStudentIds || []).includes(st.id) || st.guardianId === activeParentObj?.id)
    : students;

  const studentResults: SearchResultItem[] = scopedStudents.map(st => {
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

  // Map staff to unified search results (Scope Enforced)
  const scopedStaff = role === UserRole.STUDENT || role === UserRole.PARENT
    ? staff.filter(sf => sf.type === StaffType.TEACHING || (sf.type as string) === "Teaching")
    : staff;

  const staffResults: SearchResultItem[] = scopedStaff.map(sf => {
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

  // Map parents to unified search results (Scope Enforced)
  const scopedParents = role === UserRole.STUDENT
    ? parents.filter(pt => pt.id === activeStudentObj?.guardianId || (Array.isArray(pt.linkedStudentIds) && pt.linkedStudentIds.includes(activeStudentObj?.id || "")))
    : role === UserRole.PARENT
    ? parents.filter(pt => pt.id === activeParentObj?.id)
    : parents;

  const parentResults: SearchResultItem[] = scopedParents.map(pt => {
    const childrenNames = students
      .filter(st => st.guardianId === pt.id || (Array.isArray(pt.linkedStudentIds) && pt.linkedStudentIds.includes(st.id)))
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
    if (role === UserRole.STUDENT || role === UserRole.PARENT) {
      onClose();
      return;
    }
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
                        <span className="text-[10px] uppercase font-bold text-slate-400">Mode of Study</span>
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
                  st => st.guardianId === pt.id || (Array.isArray(pt.linkedStudentIds) && pt.linkedStudentIds.includes(st.id))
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
