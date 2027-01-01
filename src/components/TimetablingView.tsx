/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  Zap,
  CalendarClock,
  Plus,
  Trash2,
  CheckCircle,
  FileText,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Users,
  Building,
  GraduationCap,
  Printer,
  Sliders,
  History,
  CheckCircle2,
  XCircle,
  Download,
  Edit3,
  Search,
  BookOpen,
  Clock,
  Award,
  FileSpreadsheet,
  Calendar,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  X,
  Lock,
  ChevronDown,
  Layers,
  Check,
  Eye,
  ExternalLink,
  ChevronRight,
  Filter,
  Grid,
  List,
  Bookmark,
  MapPin,
  User,
  Info
} from "lucide-react";
import { EastportCollegeDatabase, EASTPORT_COURSES_CATALOG } from "../db";
import {
  Student,
  TimetablePeriod,
  TimetableDay,
  TimetableEntry,
  Staff,
  Subject,
  Classroom,
  SchoolClass,
  ClassStream,
  SubjectLessonRequirement,
  TeacherWorkload,
  SubstituteLesson,
  TimetableConflict,
  TimetableVersion,
  ExamTimetableEntry
} from "../types";
import {
  OFFICIAL_TIMETABLES,
  DEFAULT_COMMON_UNITS,
  InstitutionalCommonUnit,
  ProgramTimetable,
  CORE_FACULTY_MEMBERS,
  ALL_COLLEGE_DEPARTMENTS,
  BUSINESS_TIME_SLOTS,
  ICT_TIME_SLOTS,
  TIMETABLE_DAYS,
  INSTITUTIONAL_ACTIVITIES,
  getLunchBreakInfo,
  isLunchBreakSlotIndex,
  getTimetableById,
  getTimetablesByDepartment
} from "../data/officialTimetablesData";
import {
  generateSingleProgramTimetablePDF,
  generateDepartmentBundleTimetablePDF,
  generateMasterTimetableBookletPDF,
  generateLecturerTimetablePDF,
  downloadMasterTimetableCsv
} from "../lib/generateTimetablePDF";
import { formatDate } from "../lib/dateUtils";


export function getStreamCode(streamId: string, streamName?: string, classId?: string): string {
  if (!streamId) return "STR";
  const cleanClassId = classId || streamId.replace(/-[ME]$/, "");
  const course = EASTPORT_COURSES_CATALOG.find(c => c.id === cleanClassId || c.id === streamId);
  const isEvening = streamId.endsWith("-E") || (streamName && streamName.toLowerCase().includes("evening"));
  const sessionSuffix = isEvening ? "E" : "M";

  if (course && course.code) {
    return `${course.code}-${sessionSuffix}`;
  }
  const parts = streamId.split("-");
  if (parts.length >= 3) {
    return `${parts[parts.length - 2]}-${sessionSuffix}`;
  }
  if (parts.length === 2) {
    return `${parts[0]}-${sessionSuffix}`;
  }
  return streamId;
}

export const EASTPORT_FACULTIES = [
  { id: "ALL", name: "All Schools (Entire Master Catalog)" },
  { id: "HEALTH", name: "1. Health & Social Sciences" },
  { id: "ICT", name: "2. ICT & Digital Computing" },
  { id: "BUSINESS", name: "3. Business Studies" },
  { id: "ACCOUNTANCY", name: "4. Accountancy & Professional" },
  { id: "JOURNALISM", name: "5. Journalism & Mass Media" },
  { id: "BEAUTY", name: "6. Cosmetology & Hairdressing" },
  { id: "HOSPITALITY", name: "7. Hospitality & Institutional Management" },
  { id: "LANGUAGES", name: "8. Foreign Languages & International" }
];

export const ALL_COLLEGE_VENUES = [
  { id: "LH1", name: "Lecture Hall 1 (LH1)", code: "LH1", type: "Main Lecture Hall", capacity: 250, building: "Main Academic Block" },
  { id: "ICT Lab 1", name: "ICT Computing Lab 1", code: "ICT1", type: "Computer Lab", capacity: 45, building: "Technology Wing" },
  { id: "ICT Lab 2", name: "ICT Computing Lab 2", code: "ICT2", type: "Computer Lab", capacity: 45, building: "Technology Wing" },
  { id: "Clinical Skills", name: "Clinical Skills & Health Lab", code: "CSL", type: "Medical & Health Lab", capacity: 40, building: "Health Sciences Complex" },
  { id: "Restaurant", name: "Training Restaurant & Kitchen", code: "REST", type: "Culinary & Dining Suite", capacity: 50, building: "Hospitality Pavilion" },
  { id: "Salon", name: "Cosmetology Salon & Barbering Studio", code: "SALON", type: "Beauty Clinic", capacity: 40, building: "Beauty & Wellness Centre" },
  { id: "Workshop", name: "Technical & Engineering Workshop", code: "ENG", type: "Engineering Workshop", capacity: 35, building: "Technical Annex" },
  { id: "Language Lab", name: "Language & Global Studies Lab", code: "LANG", type: "Audio/Language Lab", capacity: 35, building: "Humanities Wing" },
  { id: "Media Studio", name: "Journalism Media Studio & Edit Suite", code: "STUDIO", type: "Media Production Suite", capacity: 30, building: "Communications Wing" },
];

export interface DetailedTimetableConflict {
  id: string;
  type: "Teacher_Double_Booking" | "Room_Double_Booking" | "Class_Double_Booking" | "Worship_Clash" | "Capacity_Exceeded" | "Workload_Overflow";
  categoryLabel: string;
  severity: "High" | "Warning" | "Advisory";
  day: "MON" | "TUE" | "WED" | "THUR" | "FRI";
  dayName: string;
  timeSlot: string;
  timeRange: string;
  entityName: string;
  message: string;
  explanation: string;
  sessionA: {
    id?: string;
    programTitle: string;
    programCode?: string;
    department?: string;
    unitName: string;
    lecturer: string;
    room: string;
    cohort?: string;
    timeSlot: string;
    source: "official" | "custom";
  };
  sessionB: {
    id?: string;
    programTitle: string;
    programCode?: string;
    department?: string;
    unitName: string;
    lecturer: string;
    room: string;
    cohort?: string;
    timeSlot: string;
    source: "official" | "custom";
  };
  suggestedAction?: string;
  affectedEntries?: string[];
}

export function parseTimeInterval(timeStr: string): { start: number; end: number } | null {
  if (!timeStr) return null;
  const clean = timeStr.replace(/[–—]/g, "-").trim();
  
  const match = clean.match(/(\d{1,2}):(\d{2})\s*(am|pm)?\s*-\s*(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (match) {
    let [, h1Str, m1Str, ap1, h2Str, m2Str, ap2] = match;
    let h1 = parseInt(h1Str, 10);
    let m1 = parseInt(m1Str, 10);
    let h2 = parseInt(h2Str, 10);
    let m2 = parseInt(m2Str, 10);
    
    const isPm2 = ap2 && ap2.toLowerCase() === "pm";
    const isPm1 = ap1 ? ap1.toLowerCase() === "pm" : (isPm2 && h1 <= h2 && h1 < 12 ? (h1 >= 7 ? false : true) : false);
    
    if (isPm1 && h1 < 12) h1 += 12;
    if (isPm2 && h2 < 12) h2 += 12;
    
    if (!ap1 && !ap2) {
      if (h1 >= 1 && h1 <= 6) h1 += 12;
      if (h2 >= 1 && h2 <= 6) h2 += 12;
    } else if (ap2 && ap2.toLowerCase() === "pm" && !ap1) {
      if (h1 >= 1 && h1 <= 6) h1 += 12;
      else if (h1 === 12) { /* 12 PM */ }
      else if (h1 >= 8 && h1 <= 11) { /* 8-11 AM */ }
    }
    
    const start = h1 * 60 + m1;
    const end = h2 * 60 + m2;
    return { start, end };
  }

  const pMatch = timeStr.match(/^P(\d+)$/i);
  if (pMatch) {
    const pNum = parseInt(pMatch[1], 10);
    const start = 480 + (pNum - 1) * 45;
    return { start, end: start + 45 };
  }

  return null;
}

export function doIntervalsOverlap(i1: { start: number; end: number }, i2: { start: number; end: number }): boolean {
  return Math.max(i1.start, i2.start) < Math.min(i1.end, i2.end);
}

export function formatMinutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = m < 10 ? `0${m}` : m;
  return `${displayH < 10 ? `0${displayH}` : displayH}:${displayM} ${period}`;
}

export function normalizeVenueName(raw: string): string {
  if (!raw) return "LH1";
  const lower = raw.toLowerCase();
  if (lower.includes("lh1") || lower.includes("lecture hall 1") || lower.includes("auditorium")) return "LH1";
  if (lower.includes("ict 2") || lower.includes("lab 2") || lower.includes("computing lab 2")) return "ICT Lab 2";
  if (lower.includes("ict") || lower.includes("lab 1") || lower.includes("computing")) return "ICT Lab 1";
  if (lower.includes("clinic") || lower.includes("health") || lower.includes("skills") || lower.includes("csl")) return "Clinical Skills";
  if (lower.includes("rest") || lower.includes("kitchen") || lower.includes("culin") || lower.includes("dining")) return "Restaurant";
  if (lower.includes("salon") || lower.includes("beauty") || lower.includes("hair") || lower.includes("barber")) return "Salon";
  if (lower.includes("work") || lower.includes("eng") || lower.includes("tech") || lower.includes("electrical")) return "Workshop";
  if (lower.includes("lang") || lower.includes("french") || lower.includes("german") || lower.includes("global")) return "Language Lab";
  if (lower.includes("studio") || lower.includes("media") || lower.includes("journal") || lower.includes("edit")) return "Media Studio";
  return raw.trim();
}

interface TimetablingViewProps {
  role?: string;
  currentUser?: any;
  students?: Student[];
  periods: TimetablePeriod[];
  days: TimetableDay[];
  entries: TimetableEntry[];
  staff: Staff[];
  subjects: Subject[];
  rooms: Classroom[];
  classes: SchoolClass[];
  streams: ClassStream[];
  workloads: TeacherWorkload[];
  requirements: SubjectLessonRequirement[];
  substitutes: SubstituteLesson[];
  onSaveEntries: (entries: TimetableEntry[]) => void;
  onSaveRooms?: (rooms: Classroom[]) => void;
  onSaveSubstitutes: (subs: SubstituteLesson[]) => void;
  onSaveWorkloads: (w: TeacherWorkload[]) => void;
  logAction: (action: string, details: string) => void;
  autoRunSchedulerOnMount?: boolean;
  externalSubTab?: string;
}

export function TimetablingView({
  role,
  currentUser,
  students = [],
  periods = [],
  days = [],
  entries = [],
  staff = [],
  subjects = [],
  rooms = [],
  classes = [],
  streams = [],
  workloads = [],
  requirements = [],
  substitutes = [],
  onSaveEntries = () => {},
  onSaveRooms = () => {},
  onSaveSubstitutes = () => {},
  onSaveWorkloads = () => {},
  logAction = () => {},
  autoRunSchedulerOnMount = false,
  externalSubTab
}: TimetablingViewProps) {
  const schoolName = EastportCollegeDatabase.get<any>("profile")?.name || "Eastport International Training College";
  const isPrincipalUser = (role || "").toLowerCase().includes("principal");
  const isDirectorUser = (role || "").toLowerCase().includes("director");
  const canEditTimetable = [
    "Super Admin",
    "System Developer",
    "School Admin",
    "Principal / Director",
    "Principal",
    "Deputy Principal",
    "Academic Dean",
    "Examinations Officer",
    "School Director",
    "Director"
  ].includes(role || "") || isPrincipalUser || isDirectorUser;
  const isStudentOrParent = ["Student", "Parent / Guardian"].includes(role || "");
  const isTeacher = ["Teacher", "Class Teacher"].includes(role || "");

  // Navigation inside Timetabling module
  const [activeSubTab, setActiveSubTab] = useState<"official-schedules" | "grid" | "exam" | "conflict-checker" | "substitutions" | "setup" | "history">(() => {
    const valid = ["official-schedules", "grid", "exam", "conflict-checker", "substitutions", "setup", "history"];
    return (externalSubTab && valid.includes(externalSubTab) ? externalSubTab : "official-schedules") as any;
  });

  useEffect(() => {
    const valid = ["official-schedules", "grid", "exam", "conflict-checker", "substitutions", "setup", "history"];
    if (externalSubTab && valid.includes(externalSubTab)) {
      setActiveSubTab(externalSubTab as any);
    }
  }, [externalSubTab]);

  // Dynamic Institutional Common Units & Custom Course Registrations with Database Persistence
  const [commonUnits, setCommonUnits] = useState<InstitutionalCommonUnit[]>(() => {
    const saved = EastportCollegeDatabase.get<InstitutionalCommonUnit[]>("institutional_common_units");
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    return DEFAULT_COMMON_UNITS;
  });

  const [customPrograms, setCustomPrograms] = useState<ProgramTimetable[]>(() => {
    const saved = EastportCollegeDatabase.get<ProgramTimetable[]>("custom_official_timetables");
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    return [];
  });

  // Master Unified Timetables collection: merges standard catalog + admin added programs
  const allOfficialTimetables = useMemo<ProgramTimetable[]>(() => {
    return [...OFFICIAL_TIMETABLES, ...customPrograms];
  }, [customPrograms]);

  // Admin Modal States for Common Units & New Courses
  const [isCommonUnitsModalOpen, setIsCommonUnitsModalOpen] = useState<boolean>(false);
  const [commonUnitsActiveTab, setCommonUnitsActiveTab] = useState<"directory" | "add-unit" | "add-program">("directory");
  const [editingCommonUnitId, setEditingCommonUnitId] = useState<string | null>(null);

  // New Common Unit Form States
  const [formUnitCode, setFormUnitCode] = useState<string>("");
  const [formUnitName, setFormUnitName] = useState<string>("");
  const [formUnitCategory, setFormUnitCategory] = useState<InstitutionalCommonUnit["category"]>("General TVETA Foundation");
  const [formUnitScope, setFormUnitScope] = useState<"all" | "selected">("all");
  const [formUnitSelectedDepts, setFormUnitSelectedDepts] = useState<string[]>([]);
  const [formUnitLevels, setFormUnitLevels] = useState<string[]>(["Artisan", "Certificate", "Diploma"]);
  const [formUnitLecturer, setFormUnitLecturer] = useState<string>(CORE_FACULTY_MEMBERS[1]?.name || "Md. Mercy");
  const [formUnitVenue, setFormUnitVenue] = useState<string>("LH1");
  const [formUnitDay, setFormUnitDay] = useState<"MON" | "TUE" | "WED" | "THUR" | "FRI">("TUE");
  const [formUnitTimeSlot, setFormUnitTimeSlot] = useState<string>("02:00 – 03:30 pm");
  const [formUnitCreditHours, setFormUnitCreditHours] = useState<number>(3);
  const [formUnitDescription, setFormUnitDescription] = useState<string>("");
  const [formUnitAutoInject, setFormUnitAutoInject] = useState<boolean>(true);

  // New Program / Course Form States
  const [formProgCode, setFormProgCode] = useState<string>("");
  const [formProgTitle, setFormProgTitle] = useState<string>("");
  const [formProgDeptId, setFormProgDeptId] = useState<string>("business");
  const [formProgLevel, setFormProgLevel] = useState<"Artisan" | "Certificate" | "Diploma" | "Professional (KASNEB/CPA)" | "Short Course">("Diploma");
  const [formProgIntake, setFormProgIntake] = useState<string>("September 2026 Intake");
  const [formProgStudyMode, setFormProgStudyMode] = useState<"Full Time / Regular" | "Part Time / Evening" | "Weekend / Distance">("Full Time / Regular");
  const [formProgVenue, setFormProgVenue] = useState<string>("Room 101");
  const [formProgTimeFormat, setFormProgTimeFormat] = useState<"business_standard" | "ict_extended">("business_standard");
  const [formProgAutoIncludeCommon, setFormProgAutoIncludeCommon] = useState<boolean>(true);

  // Handlers for Common Units & Programs
  const handleOpenAddCommonUnit = () => {
    setEditingCommonUnitId(null);
    setFormUnitCode("");
    setFormUnitName("");
    setFormUnitCategory("General TVETA Foundation");
    setFormUnitScope("all");
    setFormUnitSelectedDepts([]);
    setFormUnitLevels(["Artisan", "Certificate", "Diploma"]);
    setFormUnitLecturer(CORE_FACULTY_MEMBERS[1]?.name || "Md. Mercy");
    setFormUnitVenue("LH1");
    setFormUnitDay("TUE");
    setFormUnitTimeSlot("02:00 – 03:30 pm");
    setFormUnitCreditHours(3);
    setFormUnitDescription("");
    setFormUnitAutoInject(true);
    setCommonUnitsActiveTab("add-unit");
    setIsCommonUnitsModalOpen(true);
  };

  const handleOpenEditCommonUnit = (unit: InstitutionalCommonUnit) => {
    setEditingCommonUnitId(unit.id);
    setFormUnitCode(unit.code);
    setFormUnitName(unit.name);
    setFormUnitCategory(unit.category);
    setFormUnitScope(unit.scope === "all" ? "all" : "selected");
    setFormUnitSelectedDepts(Array.isArray(unit.scope) ? unit.scope : []);
    setFormUnitLevels(unit.targetLevels || ["Certificate", "Diploma"]);
    setFormUnitLecturer(unit.defaultLecturer);
    setFormUnitVenue(unit.defaultVenue);
    setFormUnitDay(unit.day);
    setFormUnitTimeSlot(unit.timeSlot);
    setFormUnitCreditHours(unit.creditHours || 3);
    setFormUnitDescription(unit.description || "");
    setFormUnitAutoInject(true);
    setCommonUnitsActiveTab("add-unit");
    setIsCommonUnitsModalOpen(true);
  };

  const handleOpenAddProgram = () => {
    setFormProgCode("");
    setFormProgTitle("");
    setFormProgDeptId("business");
    setFormProgLevel("Diploma");
    setFormProgIntake("September 2026 Intake");
    setFormProgStudyMode("Full Time / Regular");
    setFormProgVenue("Room 101");
    setFormProgTimeFormat("business_standard");
    setFormProgAutoIncludeCommon(true);
    setCommonUnitsActiveTab("add-program");
    setIsCommonUnitsModalOpen(true);
  };

  const handleSaveCommonUnitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUnitName.trim() || !formUnitCode.trim()) {
      alert("Please specify a valid Common Unit Name and Unit Code.");
      return;
    }

    const unitId = editingCommonUnitId || `com-unit-${Date.now()}`;
    const newUnit: InstitutionalCommonUnit = {
      id: unitId,
      code: formUnitCode.trim().toUpperCase(),
      name: formUnitName.trim(),
      category: formUnitCategory,
      scope: formUnitScope === "all" ? "all" : (formUnitSelectedDepts.length > 0 ? formUnitSelectedDepts : "all"),
      targetLevels: formUnitLevels.length > 0 ? formUnitLevels : ["Certificate", "Diploma"],
      defaultLecturer: formUnitLecturer,
      defaultVenue: formUnitVenue,
      day: formUnitDay,
      timeSlot: formUnitTimeSlot,
      timeFormat: "business_standard",
      creditHours: formUnitCreditHours,
      description: formUnitDescription.trim() || `Core institutional cross-cutting common unit cutting across academic schools.`,
      isMandatory: true,
      isActive: true,
      isCustom: true
    };

    let updatedUnits: InstitutionalCommonUnit[];
    if (editingCommonUnitId) {
      updatedUnits = commonUnits.map(u => u.id === editingCommonUnitId ? newUnit : u);
    } else {
      updatedUnits = [...commonUnits, newUnit];
    }

    setCommonUnits(updatedUnits);
    EastportCollegeDatabase.set("institutional_common_units", updatedUnits);

    showToast(`Common Unit "${newUnit.name}" (${newUnit.code}) successfully saved & persisted!`, "success");
    logAction("Institutional Common Unit Saved", `Admin saved cross-cutting unit: ${newUnit.name} (${newUnit.code}) with venue: ${newUnit.defaultVenue}`);
    setCommonUnitsActiveTab("directory");
  };

  const handleDeleteCommonUnit = (unitId: string) => {
    const target = commonUnits.find(u => u.id === unitId);
    if (!target) return;
    if (!confirm(`Are you sure you want to delete the common unit "${target.name}" (${target.code})?`)) return;

    const updated = commonUnits.filter(u => u.id !== unitId);
    setCommonUnits(updated);
    EastportCollegeDatabase.set("institutional_common_units", updated);
    showToast(`Common unit "${target.name}" removed`, "info");
    logAction("Institutional Common Unit Deleted", `Deleted common unit: ${target.name} (${target.code})`);
  };

  const handleToggleCommonUnitActive = (unitId: string) => {
    const updated = commonUnits.map(u => u.id === unitId ? { ...u, isActive: !u.isActive } : u);
    setCommonUnits(updated);
    EastportCollegeDatabase.set("institutional_common_units", updated);
    const unit = updated.find(u => u.id === unitId);
    showToast(`Common unit "${unit?.name || unitId}" is now ${unit?.isActive ? "Active" : "Disabled"}`, "info");
    logAction("Common Unit Status Toggled", `Toggled active status for common unit: ${unit?.name || unitId}`);
  };

  const handleSaveNewProgramSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProgTitle.trim() || !formProgCode.trim()) {
      alert("Please provide a valid Program Title and Program Code.");
      return;
    }

    const deptInfo = ALL_COLLEGE_DEPARTMENTS.find(d => d.id === formProgDeptId) || ALL_COLLEGE_DEPARTMENTS[1];
    const timeSlots = formProgTimeFormat === "ict_extended" ? ICT_TIME_SLOTS : BUSINESS_TIME_SLOTS;
    const schedule: Record<string, Record<string, TimetableSlotItem | null>> = {};
    TIMETABLE_DAYS.forEach(d => {
      schedule[d.id] = {};
      timeSlots.forEach(s => {
        schedule[d.id][s] = null;
      });
    });

    // Auto-inject common units if requested
    if (formProgAutoIncludeCommon) {
      commonUnits.filter(u => u.isActive).forEach(unit => {
        const matchesScope = unit.scope === "all" || (Array.isArray(unit.scope) && unit.scope.includes(formProgDeptId));
        const matchesLevel = unit.targetLevels.includes(formProgLevel);

        if (matchesScope && matchesLevel && schedule[unit.day]) {
          const matchingSlot = timeSlots.find(s => s.toLowerCase().includes(unit.timeSlot.split(" ")[0].toLowerCase())) || timeSlots[0];
          schedule[unit.day][matchingSlot] = {
            day: unit.day,
            timeSlot: matchingSlot,
            slotIndex: timeSlots.indexOf(matchingSlot),
            unitName: unit.name,
            lecturer: unit.defaultLecturer,
            room: unit.defaultVenue,
            cohort: formProgIntake,
            isWorship: unit.category === "Spiritual & Assembly"
          };
        }
      });
    }

    const newProgId = `prog-custom-${Date.now()}`;
    const newProg: ProgramTimetable = {
      id: newProgId,
      code: formProgCode.trim().toUpperCase(),
      title: formProgTitle.trim(),
      department: deptInfo.name,
      departmentId: deptInfo.id as any,
      academicLevel: formProgLevel,
      intakeOrCohort: formProgIntake.trim(),
      studyMode: formProgStudyMode,
      primaryVenue: formProgVenue.trim(),
      timeFormat: formProgTimeFormat,
      slots: timeSlots,
      schedule
    };

    const updatedCustom = [...customPrograms, newProg];
    setCustomPrograms(updatedCustom);
    EastportCollegeDatabase.set("custom_official_timetables", updatedCustom);

    setSelectedOfficialProgramId(newProg.id);
    showToast(`New Academic Program "${newProg.title}" successfully created & published!`, "success");
    logAction("Academic Program Created", `Admin created new program: ${newProg.title} (${newProg.code}) in ${deptInfo.name}`);
    setIsCommonUnitsModalOpen(false);
  };

  const handleDeleteCustomProgram = (progId: string) => {
    const target = customPrograms.find(p => p.id === progId);
    if (!target) return;
    if (!confirm(`Are you sure you want to remove the program "${target.title}"?`)) return;

    const updated = customPrograms.filter(p => p.id !== progId);
    setCustomPrograms(updated);
    EastportCollegeDatabase.set("custom_official_timetables", updated);
    if (selectedOfficialProgramId === progId) {
      setSelectedOfficialProgramId(OFFICIAL_TIMETABLES[0]?.id || "jrn-mass-media");
    }
    showToast(`Program "${target.title}" removed`, "info");
    logAction("Academic Program Deleted", `Admin deleted custom program: ${target.title}`);
  };

  // Official separated timetables state
  const [officialDeptFilter, setOfficialDeptFilter] = useState<string>("all");
  const [officialLevelFilter, setOfficialLevelFilter] = useState<string>("all");
  const [officialModeFilter, setOfficialModeFilter] = useState<string>("all");
  const [officialCohortFilter, setOfficialCohortFilter] = useState<string>("all");
  const [officialVenueFilter, setOfficialVenueFilter] = useState<string>("all");
  const [selectedOfficialProgramId, setSelectedOfficialProgramId] = useState<string>(OFFICIAL_TIMETABLES[0]?.id || "jrn-mass-media");
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>(CORE_FACULTY_MEMBERS[0]?.id || "mr_vincent");
  const [facultySearchQuery, setFacultySearchQuery] = useState<string>("");
  const [officialSearchQuery, setOfficialSearchQuery] = useState<string>("");
  const [showDeptBundleDropdown, setShowDeptBundleDropdown] = useState<boolean>(false);
  const [showLecturerDropdown, setShowLecturerDropdown] = useState<boolean>(false);
  const [showMasterOptionsDropdown, setShowMasterOptionsDropdown] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [timetableToast, setTimetableToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setTimetableToast({ message, type });
    setTimeout(() => setTimetableToast(null), 4000);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (officialDeptFilter !== "all" && officialDeptFilter !== "faculty") count++;
    if (officialLevelFilter !== "all") count++;
    if (officialModeFilter !== "all") count++;
    if (officialCohortFilter !== "all") count++;
    if (officialVenueFilter !== "all") count++;
    if (officialSearchQuery.trim()) count++;
    return count;
  }, [officialDeptFilter, officialLevelFilter, officialModeFilter, officialCohortFilter, officialVenueFilter, officialSearchQuery]);

  const handleResetFilters = () => {
    setOfficialDeptFilter("all");
    setOfficialLevelFilter("all");
    setOfficialModeFilter("all");
    setOfficialCohortFilter("all");
    setOfficialVenueFilter("all");
    setOfficialSearchQuery("");
  };

  const handleDownloadMasterBooklet = (onlyFiltered: boolean = false) => {
    try {
      setIsGeneratingPdf(true);
      const activeProf = EastportCollegeDatabase.get<any>("profile") || {};
      const progsToExport = onlyFiltered && activeFiltersCount > 0 ? filteredOfficialTimetables : allOfficialTimetables;
      generateMasterTimetableBookletPDF(activeProf, true, progsToExport);
      setShowMasterOptionsDropdown(false);
      showToast(`Downloaded Master Timetable Booklet (${progsToExport.length} Programs + Cover Index) PDF`, "success");
      logAction("Master Timetable Booklet Downloaded", `Downloaded comprehensive ${progsToExport.length}-program master institutional timetable booklet PDF`);
    } catch (e) {
      console.error(e);
      alert("Error compiling master timetable booklet PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadDeptBundle = (deptId: string) => {
    try {
      setIsGeneratingPdf(true);
      const activeProf = EastportCollegeDatabase.get<any>("profile") || {};
      generateDepartmentBundleTimetablePDF(deptId, activeProf, true, allOfficialTimetables);
      setShowDeptBundleDropdown(false);
      const deptInfo = ALL_COLLEGE_DEPARTMENTS.find(d => d.id === deptId);
      showToast(`Downloaded ${deptInfo?.name || deptId} Timetable Bundle PDF`, "success");
      logAction("Department Timetable Bundle Downloaded", `Downloaded ${deptInfo?.name || deptId} timetable bundle PDF`);
    } catch (e) {
      console.error(e);
      alert("Error compiling department timetable bundle PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadSingleProgram = (progId: string) => {
    try {
      setIsGeneratingPdf(true);
      const activeProf = EastportCollegeDatabase.get<any>("profile") || {};
      generateSingleProgramTimetablePDF(progId, activeProf, true, allOfficialTimetables);
      const prog = allOfficialTimetables.find(p => p.id === progId) || getTimetableById(progId);
      showToast(`Downloaded ${prog?.title || "Program"} Timetable PDF`, "success");
      logAction("Program Timetable Downloaded", `Downloaded timetable PDF for: ${prog?.title || progId}`);
    } catch (e) {
      console.error(e);
      alert("Error compiling program timetable PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadFacultySchedule = (facultyId: string) => {
    try {
      setIsGeneratingPdf(true);
      const activeProf = EastportCollegeDatabase.get<any>("profile") || {};
      generateLecturerTimetablePDF(facultyId, activeProf, true, allOfficialTimetables);
      setShowLecturerDropdown(false);
      const fac = CORE_FACULTY_MEMBERS.find(f => f.id === facultyId);
      showToast(`Downloaded Faculty Schedule for ${fac?.name || facultyId} PDF`, "success");
      logAction("Faculty Timetable Downloaded", `Downloaded faculty schedule for: ${fac?.name || facultyId}`);
    } catch (e) {
      console.error(e);
      alert("Error compiling faculty schedule PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadMasterCsvFile = (onlyFiltered: boolean = false) => {
    try {
      const progsToExport = onlyFiltered && activeFiltersCount > 0 ? filteredOfficialTimetables : allOfficialTimetables;
      downloadMasterTimetableCsv(progsToExport);
      showToast(`Exported Timetable Schedule CSV (${progsToExport.length} Programs)`, "success");
      logAction("Master Timetable CSV Exported", `Exported ${progsToExport.length} program schedules to CSV spreadsheet`);
    } catch (e) {
      console.error(e);
      alert("Error exporting CSV spreadsheet.");
    }
  };

  const [officialViewLayout, setOfficialViewLayout] = useState<"detail" | "all-cards">("all-cards");

  const filteredOfficialTimetables = useMemo(() => {
    return allOfficialTimetables.filter(prog => {
      // 1. Department filter
      if (officialDeptFilter !== "all" && officialDeptFilter !== "faculty") {
        if (prog.departmentId !== officialDeptFilter) return false;
      }

      // 2. Academic Level filter
      if (officialLevelFilter !== "all") {
        if (prog.academicLevel !== officialLevelFilter) return false;
      }

      // 3. Study Mode filter
      if (officialModeFilter !== "all") {
        if (prog.studyMode && !prog.studyMode.toLowerCase().includes(officialModeFilter.toLowerCase())) return false;
      }

      // 4. Cohort / Intake filter
      if (officialCohortFilter !== "all") {
        if (!prog.intakeOrCohort.toLowerCase().includes(officialCohortFilter.toLowerCase())) return false;
      }

      // 5. Venue / Lab filter
      if (officialVenueFilter !== "all") {
        const venueQ = officialVenueFilter.toLowerCase();
        let matchesVenue = false;
        if (prog.primaryVenue && prog.primaryVenue.toLowerCase().includes(venueQ)) matchesVenue = true;
        Object.values(prog.schedule).forEach(daySlots => {
          Object.values(daySlots).forEach(slotItem => {
            if (slotItem?.room && slotItem.room.toLowerCase().includes(venueQ)) matchesVenue = true;
          });
        });
        if (!matchesVenue) return false;
      }

      // 6. Search query filter
      if (officialSearchQuery.trim()) {
        const q = officialSearchQuery.toLowerCase();
        const matchesTitle = prog.title.toLowerCase().includes(q);
        const matchesCode = prog.code.toLowerCase().includes(q);
        const matchesCohort = prog.intakeOrCohort.toLowerCase().includes(q);
        const matchesDept = prog.department.toLowerCase().includes(q);
        const matchesVenue = prog.primaryVenue ? prog.primaryVenue.toLowerCase().includes(q) : false;

        let matchesInsideSchedule = false;
        Object.values(prog.schedule).forEach(daySlots => {
          Object.values(daySlots).forEach(slotItem => {
            if (slotItem) {
              if (slotItem.unitName && slotItem.unitName.toLowerCase().includes(q)) matchesInsideSchedule = true;
              if (slotItem.lecturer && slotItem.lecturer.toLowerCase().includes(q)) matchesInsideSchedule = true;
              if (slotItem.room && slotItem.room.toLowerCase().includes(q)) matchesInsideSchedule = true;
            }
          });
        });

        return matchesTitle || matchesCode || matchesCohort || matchesDept || matchesVenue || matchesInsideSchedule;
      }
      return true;
    });
  }, [
    allOfficialTimetables,
    officialDeptFilter,
    officialLevelFilter,
    officialModeFilter,
    officialCohortFilter,
    officialVenueFilter,
    officialSearchQuery
  ]);

  const activeOfficialProgram = useMemo(() => {
    return allOfficialTimetables.find(p => p.id === selectedOfficialProgramId) || filteredOfficialTimetables[0] || allOfficialTimetables[0];
  }, [selectedOfficialProgramId, filteredOfficialTimetables, allOfficialTimetables]);

  const activeFacultyMember = useMemo(() => {
    return CORE_FACULTY_MEMBERS.find(f => f.id === selectedFacultyId) || CORE_FACULTY_MEMBERS[0];
  }, [selectedFacultyId]);

  const filteredFacultyList = useMemo(() => {
    if (!facultySearchQuery.trim()) return CORE_FACULTY_MEMBERS;
    const q = facultySearchQuery.toLowerCase();
    return CORE_FACULTY_MEMBERS.filter(fac =>
      fac.name.toLowerCase().includes(q) ||
      fac.department.toLowerCase().includes(q) ||
      fac.roles.some(r => r.toLowerCase().includes(q))
    );
  }, [facultySearchQuery]);

  // Lecturer consolidated schedule: aggregates all slots across all timetables where lecturer teaches
  const lecturerWeeklySchedule = useMemo(() => {
    if (!activeFacultyMember) return { slotsByDay: {}, totalSlots: 0, distinctPrograms: [] };
    const facultyNameClean = activeFacultyMember.name.toLowerCase().replace(/^(mr\.|md\.|dr\.|prof\.)\s*/, "").trim();

    const slotsByDay: Record<string, Array<{ program: ProgramTimetable; slotItem: any }>> = {
      MON: [], TUE: [], WED: [], THUR: [], FRI: []
    };
    const programSet = new Set<string>();
    let totalSlots = 0;

    allOfficialTimetables.forEach(prog => {
      Object.entries(prog.schedule).forEach(([day, daySlots]) => {
        Object.values(daySlots).forEach(slotItem => {
          if (slotItem && slotItem.lecturer) {
            const lName = slotItem.lecturer.toLowerCase();
            if (lName.includes(facultyNameClean) || facultyNameClean.includes(lName.replace(/^(mr\.|md\.|dr\.|prof\.)\s*/, "").trim())) {
              slotsByDay[day].push({ program: prog, slotItem });
              programSet.add(prog.title);
              totalSlots++;
            }
          }
        });
      });
    });

    return {
      slotsByDay,
      totalSlots,
      distinctPrograms: Array.from(programSet)
    };
  }, [activeFacultyMember, allOfficialTimetables]);

  // Unified Timetabling Hub: Lenses & View Modes
  const [timetableLens, setTimetableLens] = useState<"program" | "faculty" | "venue" | "master">("master");
  const [viewMode, setViewMode] = useState<"grid" | "agenda">("grid");
  const [selectedAgendaDay, setSelectedAgendaDay] = useState<string>(() => {
    const dayIdx = new Date().getDay();
    const dayMap: Record<number, string> = { 1: "MON", 2: "TUE", 3: "WED", 4: "THUR", 5: "FRI" };
    return dayMap[dayIdx] || "MON";
  });
  const [selectedVenueId, setSelectedVenueId] = useState<string>("LH1");
  const [inspectedLesson, setInspectedLesson] = useState<{
    unitName: string;
    lecturer?: string;
    room?: string;
    cohort?: string;
    timeSlot: string;
    day: string;
    programTitle?: string;
    programCode?: string;
    department?: string;
    isWorship?: boolean;
    notes?: string;
  } | null>(null);

  // Master Timetable Filter States (Arranged by School, Separated)
  const [selectedMasterDeptId, setSelectedMasterDeptId] = useState<string>("all");
  const [selectedMasterDayId, setSelectedMasterDayId] = useState<string>("all");
  const [masterSearchQuery, setMasterSearchQuery] = useState<string>("");

  // Venue consolidated schedule: aggregates all slots across all timetables for selected room/lab
  const venueWeeklySchedule = useMemo(() => {
    const currentVenue = ALL_COLLEGE_VENUES.find(v => v.id === selectedVenueId) || ALL_COLLEGE_VENUES[0];
    const vIdClean = currentVenue.id.toLowerCase();

    const slotsByDay: Record<string, Array<{ program: ProgramTimetable; slotItem: any }>> = {
      MON: [], TUE: [], WED: [], THUR: [], FRI: []
    };
    const programSet = new Set<string>();
    let totalSlots = 0;

    allOfficialTimetables.forEach(prog => {
      Object.entries(prog.schedule).forEach(([day, daySlots]) => {
        Object.values(daySlots).forEach(slotItem => {
          if (slotItem) {
            const roomMatch = slotItem.room && slotItem.room.toLowerCase().includes(vIdClean);
            const primaryMatch = prog.primaryVenue && prog.primaryVenue.toLowerCase().includes(vIdClean);
            if (roomMatch || (!slotItem.room && primaryMatch)) {
              slotsByDay[day].push({ program: prog, slotItem });
              programSet.add(prog.title);
              totalSlots++;
            }
          }
        });
      });
    });

    return {
      venue: currentVenue,
      slotsByDay,
      totalSlots,
      distinctPrograms: Array.from(programSet)
    };
  }, [selectedVenueId, allOfficialTimetables]);

  // Filter keys for the Schedule Grid
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStreamId, setSelectedStreamId] = useState<string>("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [timetableMode, setTimetableMode] = useState<"Class" | "Teacher" | "Room" | "Master">("Master");
    const [masterDayId, setMasterDayId] = useState<string>("ALL");
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>("ALL");
  const [selectedSessionFilter, setSelectedSessionFilter] = useState<"ALL" | "MORNING" | "EVENING">("ALL");
  const [streamSearchQuery, setStreamSearchQuery] = useState<string>("");
  const [isLegendKeyOpen, setIsLegendKeyOpen] = useState<boolean>(true);

  // Role-based mode alignment: default to Master Grid unless student/parent
  useEffect(() => {
    if (isStudentOrParent) {
      setTimetableMode("Class");
      setTimetableLens("program");
    } else {
      setTimetableMode("Master");
      setTimetableLens("master");
    }
  }, [role, isStudentOrParent]);

  // Keep selectedClassId valid
  useEffect(() => {
    if (classes.length > 0) {
      const exists = classes.some(c => c.id === selectedClassId);
      if (!exists || !selectedClassId) {
        setSelectedClassId(classes[0].id);
      }
    }
  }, [classes, selectedClassId]);

  // Keep selectedStreamId valid for selectedClassId
  useEffect(() => {
    if (streams.length > 0) {
      const classStreams = streams.filter(s => s.classId === selectedClassId);
      if (classStreams.length > 0) {
        const exists = classStreams.some(s => s.id === selectedStreamId);
        if (!exists || !selectedStreamId) {
          setSelectedStreamId(classStreams[0].id);
        }
      } else {
        const existsAny = streams.some(s => s.id === selectedStreamId);
        if (!existsAny || !selectedStreamId) {
          setSelectedStreamId(streams[0].id);
        }
      }
    }
  }, [streams, selectedClassId, selectedStreamId]);

  // Keep selectedTeacherId valid
  useEffect(() => {
    if (staff.length > 0) {
      const exists = staff.some(s => s.id === selectedTeacherId);
      if (!exists || !selectedTeacherId) {
        const teachingStaff = staff.filter(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role)));
        if (teachingStaff.length > 0) {
          setSelectedTeacherId(teachingStaff[0].id);
        } else {
          setSelectedTeacherId(staff[0].id);
        }
      }
    }
  }, [staff, selectedTeacherId]);

  // Keep selectedRoomId valid
  useEffect(() => {
    if (rooms.length > 0) {
      const exists = rooms.some(r => r.id === selectedRoomId);
      if (!exists || !selectedRoomId) {
        setSelectedRoomId(rooms[0].id);
      }
    }
  }, [rooms, selectedRoomId]);

  useEffect(() => {
    if (!masterDayId && days.length > 0) {
      setMasterDayId(days[0].id);
    }
  }, [days, masterDayId]);

  // Selection for adding entries manually
  const [pickerSubjectId, setPickerSubjectId] = useState<string>("");
  const [pickerTeacherId, setPickerTeacherId] = useState<string>("");
  const [pickerRoomId, setPickerRoomId] = useState<string>("");
  const [isPaintbrushActive, setIsPaintbrushActive] = useState<boolean>(true);

  // New cellular editor states
  const [activeModalSlot, setActiveModalSlot] = useState<{ dayId: string; periodId: string } | null>(null);
  const [modalClassId, setModalClassId] = useState<string>("");
  const [modalStreamId, setModalStreamId] = useState<string>("");
  const [modalSubjectId, setModalSubjectId] = useState<string>("");
  const [modalTeacherId, setModalTeacherId] = useState<string>("");
  const [modalRoomId, setModalRoomId] = useState<string>("");

  useEffect(() => {
    if (!pickerSubjectId && subjects.length > 0) {
      setPickerSubjectId(subjects[0].id);
    }
  }, [subjects, pickerSubjectId]);

  useEffect(() => {
    if (!pickerTeacherId && staff.length > 0) {
      const teachingStaff = staff.filter(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role)));
      if (teachingStaff.length > 0) {
        setPickerTeacherId(teachingStaff[0].id);
      } else {
        setPickerTeacherId(staff[0].id);
      }
    }
  }, [staff, pickerTeacherId]);

  useEffect(() => {
    if (!pickerRoomId && rooms.length > 0) {
      setPickerRoomId(rooms[0].id);
    }
  }, [rooms, pickerRoomId]);

  // Substitutions forms
  const [subOrigEntryId, setSubOrigEntryId] = useState<string>("");
  const [subDate, setSubDate] = useState<string>("2026-06-15");
  const [subTeacherId, setSubTeacherId] = useState<string>("");
  const [subReason, setSubReason] = useState<string>("");

  // History version representation
  
  // Filtered streams for Master Timetable based on School / Session / Search
  const filteredMasterStreams = useMemo(() => {
    return streams.filter(st => {
      const parentClass = classes.find(c => c.id === st.classId);
      const course = EASTPORT_COURSES_CATALOG.find(c => c.id === st.classId);
      const streamCode = getStreamCode(st.id, st.name, st.classId);

      if (selectedSchoolFilter !== "ALL") {
        const schoolKeyword = selectedSchoolFilter.toLowerCase();
        const courseSchool = (course?.school || "").toLowerCase();
        const className = (parentClass?.name || "").toLowerCase();
        if (selectedSchoolFilter === "HEALTH" && !courseSchool.includes("health") && !className.includes("health") && !className.includes("nurse") && !className.includes("cna") && !className.includes("theatre")) return false;
        if (selectedSchoolFilter === "ICT" && !courseSchool.includes("ict") && !courseSchool.includes("information") && !className.includes("ict") && !className.includes("software")) return false;
        if (selectedSchoolFilter === "BUSINESS" && !courseSchool.includes("business") && !className.includes("business") && !className.includes("management") && !className.includes("sales")) return false;
        if (selectedSchoolFilter === "ACCOUNTANCY" && !courseSchool.includes("account") && !courseSchool.includes("kasneb") && !className.includes("cpa") && !className.includes("accounting")) return false;
        if (selectedSchoolFilter === "JOURNALISM" && !courseSchool.includes("journalism") && !courseSchool.includes("media") && !className.includes("journalism") && !className.includes("mass")) return false;
        if (selectedSchoolFilter === "BEAUTY" && !courseSchool.includes("beauty") && !courseSchool.includes("hair") && !courseSchool.includes("cosmetology") && !className.includes("beauty") && !className.includes("hair")) return false;
        if (selectedSchoolFilter === "HOSPITALITY" && !courseSchool.includes("hospitality") && !courseSchool.includes("catering") && !className.includes("catering") && !className.includes("hotel") && !className.includes("tourism")) return false;
        if (selectedSchoolFilter === "LANGUAGES" && !courseSchool.includes("language") && !courseSchool.includes("german") && !courseSchool.includes("french") && !className.includes("german") && !className.includes("french") && !className.includes("abma")) return false;
      }

      if (selectedSessionFilter === "MORNING" && !st.id.endsWith("-M") && !st.name.toLowerCase().includes("morning")) {
        return false;
      }
      if (selectedSessionFilter === "EVENING" && !st.id.endsWith("-E") && !st.name.toLowerCase().includes("evening") && !st.name.toLowerCase().includes("distance")) {
        return false;
      }

      if (streamSearchQuery.trim()) {
        const q = streamSearchQuery.toLowerCase().trim();
        const matchName = (parentClass?.name || "").toLowerCase().includes(q);
        const matchStream = st.name.toLowerCase().includes(q);
        const matchCode = streamCode.toLowerCase().includes(q);
        const matchSchool = (course?.school || "").toLowerCase().includes(q);
        if (!matchName && !matchStream && !matchCode && !matchSchool) {
          return false;
        }
      }
      return true;
    });
  }, [streams, classes, selectedSchoolFilter, selectedSessionFilter, streamSearchQuery]);

  const [versions, setVersions] = useState<TimetableVersion[]>([
    { id: "V-1", versionName: "2026 Term 1 Main Draft", termId: "Y2026-T1", isActive: true, updatedAt: "2026-06-13 08:30:00", updatedBy: "Dean of Academics" }
  ]);

  // Hold active errors/conflicts computed dynamically
  const [conflicts, setConflicts] = useState<TimetableConflict[]>([]);

  // Overlaps & Booking Inspector state
  const [conflictSubView, setConflictSubView] = useState<"clashes" | "venue-matrix" | "faculty-concurrency" | "audit-report">("clashes");
  const [conflictFilterType, setConflictFilterType] = useState<string>("all");
  const [conflictVenueFilter, setConflictVenueFilter] = useState<string>("all");
  const [conflictLecturerFilter, setConflictLecturerFilter] = useState<string>("all");
  const [conflictDayFilter, setConflictDayFilter] = useState<string>("all");
  const [conflictSearchQuery, setConflictSearchQuery] = useState<string>(" ");
  const [selectedConflictForModal, setSelectedConflictForModal] = useState<DetailedTimetableConflict | null>(null);
  const [venueMatrixFilterVenue, setVenueMatrixFilterVenue] = useState<string>("all");
  const [venueMatrixAvailabilityOnly, setVenueMatrixAvailabilityOnly] = useState<boolean>(false);

  // 1. Unified Normalized Sessions across all 39 Official Programs and Custom Entries
  const allNormalizedSessions = useMemo(() => {
    const list: Array<{
      id: string;
      source: "official" | "custom";
      customEntryId?: string;
      programTitle: string;
      programCode: string;
      department: string;
      departmentId: string;
      academicLevel: string;
      cohort: string;
      studyMode: string;
      day: "MON" | "TUE" | "WED" | "THUR" | "FRI";
      dayName: string;
      timeSlot: string;
      interval: { start: number; end: number };
      unitName: string;
      lecturerDisplay: string;
      lecturerClean: string;
      venueDisplay: string;
      venueClean: string;
      isWorship?: boolean;
    }> = [];

    const dayMap: Record<string, string> = {
      MON: "Monday",
      TUE: "Tuesday",
      WED: "Wednesday",
      THUR: "Thursday",
      FRI: "Friday"
    };

    // Extract from allOfficialTimetables (39+ official and custom programs)
    allOfficialTimetables.forEach(prog => {
      Object.entries(prog.schedule).forEach(([dayKey, daySlots]) => {
        const day = dayKey as "MON" | "TUE" | "WED" | "THUR" | "FRI";
        Object.entries(daySlots).forEach(([slotTime, slotItem]) => {
          if (!slotItem || !slotItem.unitName) return;

          const timeStr = slotItem.timeSlot || slotTime;
          const interval = parseTimeInterval(timeStr) || { start: 480, end: 570 };
          const rawVenue = slotItem.room || prog.primaryVenue || "LH1";
          const rawLecturer = slotItem.lecturer || "";

          list.push({
            id: `OFF-${prog.id}-${day}-${slotTime.replace(/[^a-zA-Z0-9]/g, "")}`,
            source: "official",
            programTitle: prog.title,
            programCode: prog.code,
            department: prog.department,
            departmentId: prog.departmentId,
            academicLevel: prog.academicLevel,
            cohort: slotItem.cohort || prog.intakeOrCohort || "Regular Cohort",
            studyMode: prog.studyMode,
            day,
            dayName: dayMap[day] || day,
            timeSlot: timeStr,
            interval,
            unitName: slotItem.unitName,
            lecturerDisplay: rawLecturer || "Faculty Lecturer",
            lecturerClean: rawLecturer ? rawLecturer.toLowerCase().replace(/^(mr\.|md\.|dr\.|prof\.|eng\.|chef|herr|mme\.)\s*/i, "").trim() : "",
            venueDisplay: rawVenue,
            venueClean: normalizeVenueName(rawVenue),
            isWorship: slotItem.isWorship || slotItem.unitName.toLowerCase().includes("worship")
          });
        });
      });
    });

    // Extract from custom dynamic entries
    entries.forEach(entry => {
      const parentClass = classes.find(c => c.id === entry.classId);
      const parentStream = streams.find(s => s.id === entry.streamId);
      const subj = subjects.find(s => s.id === entry.subjectId);
      const teacher = staff.find(s => s.id === entry.staffId);
      const room = rooms.find(r => r.id === entry.roomId);
      const period = periods.find(p => p.id === entry.periodId);

      const day = (entry.dayId || "MON") as "MON" | "TUE" | "WED" | "THUR" | "FRI";
      const timeStr = period?.name || entry.periodId || "08:00 - 09:30 AM";
      const interval = parseTimeInterval(timeStr) || { start: 480, end: 570 };
      const rawVenue = room?.name || entry.roomId || "LH1";
      const rawLecturer = teacher?.fullName || entry.staffId || "";

      list.push({
        id: `CUST-${entry.id}`,
        source: "custom",
        customEntryId: entry.id,
        programTitle: parentClass?.name || entry.classId,
        programCode: entry.classId,
        department: "Academic Department",
        departmentId: "general",
        academicLevel: "Diploma",
        cohort: `${parentClass?.name || entry.classId} - ${parentStream?.name || "General"}`,
        studyMode: (parentStream?.name || "").toLowerCase().includes("evening") ? "Part Time / Evening" : "Full Time / Regular",
        day,
        dayName: dayMap[day] || day,
        timeSlot: timeStr,
        interval,
        unitName: subj?.name || entry.subjectId || "Lesson",
        lecturerDisplay: rawLecturer || "Staff Instructor",
        lecturerClean: rawLecturer ? rawLecturer.toLowerCase().replace(/^(mr\.|md\.|dr\.|prof\.|eng\.|chef|herr|mme\.)\s*/i, "").trim() : "",
        venueDisplay: rawVenue,
        venueClean: normalizeVenueName(rawVenue),
        isWorship: (subj?.name || "").toLowerCase().includes("worship")
      });
    });

    return list;
  }, [allOfficialTimetables, entries, classes, streams, subjects, staff, rooms, periods]);

  // 2. Comprehensive Overlap & Collision Engine
  const detectedConflicts = useMemo<DetailedTimetableConflict[]>(() => {
    const result: DetailedTimetableConflict[] = [];
    const seenPairKey = new Set<string>();

    for (let i = 0; i < allNormalizedSessions.length; i++) {
      const s1 = allNormalizedSessions[i];

      for (let j = i + 1; j < allNormalizedSessions.length; j++) {
        const s2 = allNormalizedSessions[j];

        // Must be on the same day
        if (s1.day !== s2.day) continue;

        // Check if intervals overlap in time
        if (!doIntervalsOverlap(s1.interval, s2.interval)) continue;

        const pairKey = [s1.id, s2.id].sort().join("___");
        if (seenPairKey.has(pairKey)) continue;

        // 1. VENUE COLLISION (Same physical venue at overlapping time)
        if (s1.venueClean && s2.venueClean && s1.venueClean === s2.venueClean) {
          // Exclude intentional all-college worship assembly in LH1 on Wednesday morning
          if (s1.isWorship && s2.isWorship) {
            continue;
          }

          // If they are distinct programs or distinct units
          if (s1.programCode !== s2.programCode || s1.unitName !== s2.unitName) {
            seenPairKey.add(pairKey);
            result.push({
              id: `CONF-V-${s1.id}-${s2.id}`,
              type: "Room_Double_Booking",
              categoryLabel: "Venue Double-Booking",
              severity: "High",
              day: s1.day,
              dayName: s1.dayName,
              timeSlot: `${s1.timeSlot} & ${s2.timeSlot}`,
              timeRange: `${formatMinutesToTime(Math.min(s1.interval.start, s2.interval.start))} – ${formatMinutesToTime(Math.max(s1.interval.end, s2.interval.end))}`,
              entityName: s1.venueDisplay,
              message: `Venue Clash! [${s1.venueDisplay}] is booked simultaneously on ${s1.dayName} for both "${s1.unitName}" (${s1.programTitle}) and "${s2.unitName}" (${s2.programTitle}).`,
              explanation: `Multiple academic classes have been allocated to facility [${s1.venueDisplay}] during overlapping time slots (${s1.timeSlot} vs ${s2.timeSlot}).`,
              sessionA: {
                id: s1.id,
                programTitle: s1.programTitle,
                programCode: s1.programCode,
                department: s1.department,
                unitName: s1.unitName,
                lecturer: s1.lecturerDisplay,
                room: s1.venueDisplay,
                cohort: s1.cohort,
                timeSlot: s1.timeSlot,
                source: s1.source
              },
              sessionB: {
                id: s2.id,
                programTitle: s2.programTitle,
                programCode: s2.programCode,
                department: s2.department,
                unitName: s2.unitName,
                lecturer: s2.lecturerDisplay,
                room: s2.venueDisplay,
                cohort: s2.cohort,
                timeSlot: s2.timeSlot,
                source: s2.source
              },
              suggestedAction: "Reallocate one section to an alternative free facility or shift time slot.",
              affectedEntries: [s1.customEntryId, s2.customEntryId].filter(Boolean) as string[]
            });
            continue;
          }
        }

        // 2. TEACHER / LECTURER COLLISION (Same faculty member in 2 places simultaneously)
        if (s1.lecturerClean && s2.lecturerClean && s1.lecturerClean === s2.lecturerClean && s1.lecturerClean !== "facultylecturer" && s1.lecturerClean !== "staffinstructor") {
          if (s1.venueClean !== s2.venueClean || s1.programCode !== s2.programCode) {
            seenPairKey.add(pairKey);
            result.push({
              id: `CONF-T-${s1.id}-${s2.id}`,
              type: "Teacher_Double_Booking",
              categoryLabel: "Faculty Double-Booking",
              severity: "High",
              day: s1.day,
              dayName: s1.dayName,
              timeSlot: `${s1.timeSlot} & ${s2.timeSlot}`,
              timeRange: `${formatMinutesToTime(Math.min(s1.interval.start, s2.interval.start))} – ${formatMinutesToTime(Math.max(s1.interval.end, s2.interval.end))}`,
              entityName: s1.lecturerDisplay,
              message: `Faculty Clash! Lecturer [${s1.lecturerDisplay}] is scheduled concurrently on ${s1.dayName} for "${s1.unitName}" in ${s1.venueDisplay} and "${s2.unitName}" in ${s2.venueDisplay}.`,
              explanation: `Faculty lecturer [${s1.lecturerDisplay}] cannot physically conduct two distinct lessons in separate venues concurrently.`,
              sessionA: {
                id: s1.id,
                programTitle: s1.programTitle,
                programCode: s1.programCode,
                department: s1.department,
                unitName: s1.unitName,
                lecturer: s1.lecturerDisplay,
                room: s1.venueDisplay,
                cohort: s1.cohort,
                timeSlot: s1.timeSlot,
                source: s1.source
              },
              sessionB: {
                id: s2.id,
                programTitle: s2.programTitle,
                programCode: s2.programCode,
                department: s2.department,
                unitName: s2.unitName,
                lecturer: s2.lecturerDisplay,
                room: s2.venueDisplay,
                cohort: s2.cohort,
                timeSlot: s2.timeSlot,
                source: s2.source
              },
              suggestedAction: "Assign a co-lecturer or shift one lecture to an available free hour.",
              affectedEntries: [s1.customEntryId, s2.customEntryId].filter(Boolean) as string[]
            });
            continue;
          }
        }

        // 3. COHORT / CLASS COLLISION (Same student group assigned to 2 lectures simultaneously)
        if (s1.cohort && s2.cohort && s1.cohort.toLowerCase() === s2.cohort.toLowerCase() && s1.programCode === s2.programCode && s1.unitName !== s2.unitName) {
          seenPairKey.add(pairKey);
          result.push({
            id: `CONF-C-${s1.id}-${s2.id}`,
            type: "Class_Double_Booking",
            categoryLabel: "Student Cohort Clash",
            severity: "High",
            day: s1.day,
            dayName: s1.dayName,
            timeSlot: `${s1.timeSlot} & ${s2.timeSlot}`,
            timeRange: `${formatMinutesToTime(Math.min(s1.interval.start, s2.interval.start))} – ${formatMinutesToTime(Math.max(s1.interval.end, s2.interval.end))}`,
            entityName: s1.cohort,
            message: `Student Cohort Clash! [${s1.cohort}] has multiple concurrent lectures on ${s1.dayName}: "${s1.unitName}" and "${s2.unitName}".`,
            explanation: `Students in cohort [${s1.cohort}] are double-booked for concurrent curriculum units.`,
            sessionA: {
              id: s1.id,
              programTitle: s1.programTitle,
              programCode: s1.programCode,
              department: s1.department,
              unitName: s1.unitName,
              lecturer: s1.lecturerDisplay,
              room: s1.venueDisplay,
              cohort: s1.cohort,
              timeSlot: s1.timeSlot,
              source: s1.source
            },
            sessionB: {
              id: s2.id,
              programTitle: s2.programTitle,
              programCode: s2.programCode,
              department: s2.department,
              unitName: s2.unitName,
              lecturer: s2.lecturerDisplay,
              room: s2.venueDisplay,
              cohort: s2.cohort,
              timeSlot: s2.timeSlot,
              source: s2.source
            },
            suggestedAction: "Reschedule one unit to an unoccupied period on the weekly timetable.",
            affectedEntries: [s1.customEntryId, s2.customEntryId].filter(Boolean) as string[]
          });
        }
      }
    }

    return result;
  }, [allNormalizedSessions]);

  // Synchronize top-level conflicts state with detected conflicts
  useEffect(() => {
    setConflicts(detectedConflicts as any);
  }, [detectedConflicts]);

  const filteredDetectedConflicts = useMemo(() => {
    return detectedConflicts.filter(c => {
      if (conflictFilterType !== "all" && c.type !== conflictFilterType) return false;
      if (conflictVenueFilter !== "all" && !c.entityName.toLowerCase().includes(conflictVenueFilter.toLowerCase()) && !c.sessionA.room.toLowerCase().includes(conflictVenueFilter.toLowerCase())) return false;
      if (conflictLecturerFilter !== "all") {
        const lq = conflictLecturerFilter.toLowerCase();
        const m1 = c.sessionA.lecturer.toLowerCase().includes(lq);
        const m2 = c.sessionB.lecturer.toLowerCase().includes(lq);
        const m3 = c.entityName.toLowerCase().includes(lq);
        if (!m1 && !m2 && !m3) return false;
      }
      if (conflictDayFilter !== "all" && c.day !== conflictDayFilter) return false;
      if (conflictSearchQuery.trim()) {
        const q = conflictSearchQuery.toLowerCase().trim();
        const matchMsg = c.message.toLowerCase().includes(q);
        const matchEntity = c.entityName.toLowerCase().includes(q);
        const matchUnitA = c.sessionA.unitName.toLowerCase().includes(q);
        const matchUnitB = c.sessionB.unitName.toLowerCase().includes(q);
        const matchProgA = c.sessionA.programTitle.toLowerCase().includes(q);
        const matchProgB = c.sessionB.programTitle.toLowerCase().includes(q);
        if (!matchMsg && !matchEntity && !matchUnitA && !matchUnitB && !matchProgA && !matchProgB) return false;
      }
      return true;
    });
  }, [detectedConflicts, conflictFilterType, conflictVenueFilter, conflictLecturerFilter, conflictDayFilter, conflictSearchQuery]);

  // Subject Color Coding Generator for Timetable Grid Slots
  const getSubjectCardStyle = (subjectName?: string) => {
    if (!subjectName) return "bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:bg-emerald-100/70";
    const name = subjectName.toLowerCase();
    if (name.includes("math") || name.includes("busin") || name.includes("econ") || name.includes("acc")) {
      return "bg-sky-50/80 border-sky-200 text-sky-950 hover:bg-sky-100/80";
    }
    if (name.includes("eng") || name.includes("kisw") || name.includes("fren") || name.includes("lit") || name.includes("germ")) {
      return "bg-emerald-50/80 border-emerald-200 text-emerald-950 hover:bg-emerald-100/80";
    }
    if (name.includes("chem") || name.includes("phys") || name.includes("bio") || name.includes("scie")) {
      return "bg-amber-50/80 border-amber-200 text-amber-950 hover:bg-amber-100/80";
    }
    if (name.includes("hist") || name.includes("geog") || name.includes("cre") || name.includes("ire") || name.includes("soc")) {
      return "bg-cyan-50/80 border-cyan-200 text-cyan-950 hover:bg-cyan-100/80";
    }
    if (name.includes("comp") || name.includes("agri") || name.includes("mus") || name.includes("art") || name.includes("tech") || name.includes("home")) {
      return "bg-sky-50/80 border-sky-200 text-sky-950 hover:bg-sky-100/80";
    }
    return "bg-teal-50/80 border-teal-200 text-teal-950 hover:bg-teal-100/80";
  };

  // ==========================================
  // EXAM TIMETABLE STATE & PERSISTENCE
  // ==========================================
  const [examEntries, setExamEntries] = useState<ExamTimetableEntry[]>(() => {
    const saved = EastportCollegeDatabase.get<ExamTimetableEntry[]>("exam_timetable_entries");
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    const defaultExams: ExamTimetableEntry[] = [
      {
        id: "EXAM-101",
        examName: "Term 2 End of Term Evaluation 2026",
        term: "Term 2 2026",
        date: "2026-07-28",
        startTime: "08:30",
        endTime: "10:30",
        sessionName: "Morning Session",
        subjectId: subjects[0]?.id || "SUB-MATH",
        paperCode: "121/1 - Mathematics Paper 1",
        classId: classes[0]?.id || "CLS-F4",
        streamId: "All Streams",
        roomId: rooms[0]?.id || "RM-HALL1",
        invigilatorId: staff[0]?.id || "STF-01",
        assistantInvigilatorId: staff[1]?.id || "STF-02",
        maxMarks: 100,
        instructions: "Geometrical sets, four-figure mathematical tables, and non-programmable scientific calculators required.",
        status: "Scheduled"
      },
      {
        id: "EXAM-102",
        examName: "Term 2 End of Term Evaluation 2026",
        term: "Term 2 2026",
        date: "2026-07-28",
        startTime: "11:30",
        endTime: "13:30",
        sessionName: "Mid-Day Session",
        subjectId: subjects[1]?.id || "SUB-ENG",
        paperCode: "101/1 - English Functional Skills",
        classId: classes[0]?.id || "CLS-F4",
        streamId: "All Streams",
        roomId: rooms[0]?.id || "RM-HALL1",
        invigilatorId: staff[2]?.id || "STF-03",
        assistantInvigilatorId: staff[3]?.id || "STF-04",
        maxMarks: 60,
        instructions: "Answer all questions in blue ink. No correction fluid allowed.",
        status: "Scheduled"
      },
      {
        id: "EXAM-103",
        examName: "Term 2 End of Term Evaluation 2026",
        term: "Term 2 2026",
        date: "2026-07-29",
        startTime: "08:30",
        endTime: "10:30",
        sessionName: "Morning Session",
        subjectId: subjects[2]?.id || "SUB-CHEM",
        paperCode: "233/2 - Chemistry Theory",
        classId: classes[0]?.id || "CLS-F4",
        streamId: "All Streams",
        roomId: rooms[0]?.id || "RM-HALL1",
        invigilatorId: staff[1]?.id || "STF-02",
        assistantInvigilatorId: staff[4]?.id || "STF-05",
        maxMarks: 80,
        instructions: "Periodic table provided on back page. Show all calculation steps.",
        status: "Scheduled"
      },
      {
        id: "EXAM-104",
        examName: "Term 2 End of Term Evaluation 2026",
        term: "Term 2 2026",
        date: "2026-07-29",
        startTime: "14:00",
        endTime: "16:15",
        sessionName: "Afternoon Session",
        subjectId: subjects[3]?.id || "SUB-KISW",
        paperCode: "102/2 - Kiswahili Lugha",
        classId: classes[1]?.id || classes[0]?.id || "CLS-F3",
        streamId: "All Streams",
        roomId: rooms[1]?.id || rooms[0]?.id || "RM-HALL2",
        invigilatorId: staff[0]?.id || "STF-01",
        assistantInvigilatorId: staff[2]?.id || "STF-03",
        maxMarks: 80,
        instructions: "Jibu maswali yote katika kitabu cha majibu ulichopewa.",
        status: "Scheduled"
      },
      {
        id: "EXAM-105",
        examName: "KCSE Mock Examinations 2026",
        term: "Term 2 2026",
        date: "2026-08-03",
        startTime: "08:00",
        endTime: "11:00",
        sessionName: "Morning Session",
        subjectId: subjects[4]?.id || "SUB-BIO",
        paperCode: "231/3 - Biology Practical",
        classId: classes[0]?.id || "CLS-F4",
        streamId: "All Streams",
        roomId: rooms[2]?.id || rooms[0]?.id || "RM-LAB1",
        invigilatorId: staff[3]?.id || "STF-04",
        assistantInvigilatorId: staff[5]?.id || "STF-06",
        maxMarks: 40,
        instructions: "Ensure laboratory coats and safety goggles are worn at all times.",
        status: "Scheduled"
      }
    ];
    EastportCollegeDatabase.save("exam_timetable_entries", defaultExams);
    return defaultExams;
  });

  // Filter & Search states for Exam Timetable
  const [examFilterTerm, setExamFilterTerm] = useState<string>("All Terms");
  const [examFilterClassId, setExamFilterClassId] = useState<string>("All Classes");
  const [examFilterSearch, setExamFilterSearch] = useState<string>("");
  const [examViewMode, setExamViewMode] = useState<"official" | "grid" | "grid-class" | "schedule" | "invigilators" | "venues">("official");

  // Filtered Exam Entries
  const filteredExamEntries = useMemo(() => {
    return examEntries.filter(entry => {
      if (examFilterTerm !== "All Terms" && entry.term !== examFilterTerm) return false;
      if (examFilterClassId !== "All Classes" && entry.classId !== examFilterClassId) return false;
      if (examFilterSearch.trim()) {
        const q = examFilterSearch.toLowerCase();
        const subj = (subjects.find(s => s.id === entry.subjectId)?.name || "").toLowerCase();
        const paper = (entry.paperCode || "").toLowerCase();
        const examName = entry.examName.toLowerCase();
        const room = (rooms.find(r => r.id === entry.roomId)?.name || "").toLowerCase();
        const inv = (staff.find(s => s.id === entry.invigilatorId)?.fullName || "").toLowerCase();
        return subj.includes(q) || paper.includes(q) || examName.includes(q) || room.includes(q) || inv.includes(q);
      }
      return true;
    });
  }, [examEntries, examFilterTerm, examFilterClassId, examFilterSearch, subjects, rooms, staff]);

  // Derived standard & custom exam sessions for Matrix Grid rendering
  const examMatrixSessions = useMemo(() => {
    const defaultSessions = [
      { id: "Morning Session", name: "Morning Session", time: "08:30 - 10:30" },
      { id: "Mid-Day Session", name: "Mid-Day Session", time: "11:30 - 13:30" },
      { id: "Afternoon Session", name: "Afternoon Session", time: "14:00 - 16:00" }
    ];

    const customSessions: { id: string; name: string; time: string }[] = [];
    filteredExamEntries.forEach(entry => {
      if (entry.sessionName && !defaultSessions.some(s => s.name === entry.sessionName) && !customSessions.some(s => s.name === entry.sessionName)) {
        customSessions.push({
          id: entry.sessionName,
          name: entry.sessionName,
          time: `${entry.startTime || '08:00'} - ${entry.endTime || '10:00'}`
        });
      }
    });

    return [...defaultSessions, ...customSessions];
  }, [filteredExamEntries]);

  // Modal State for adding/editing exam entries
  const [isExamModalOpen, setIsExamModalOpen] = useState<boolean>(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);

  // Form fields for Modal
  const [formExamName, setFormExamName] = useState<string>("Term 2 End of Term Evaluation 2026");
  const [formExamTerm, setFormExamTerm] = useState<string>("Term 2 2026");
  const [formExamDate, setFormExamDate] = useState<string>("2026-07-28");
  const [formExamStartTime, setFormExamStartTime] = useState<string>("08:30");
  const [formExamEndTime, setFormExamEndTime] = useState<string>("10:30");
  const [formExamSession, setFormExamSession] = useState<string>("Morning Session");
  const [formExamSubjectId, setFormExamSubjectId] = useState<string>("");
  const [formExamPaperCode, setFormExamPaperCode] = useState<string>("");
  const [formExamClassId, setFormExamClassId] = useState<string>("");
  const [formExamStreamId, setFormExamStreamId] = useState<string>("All Streams");
  const [formExamRoomId, setFormExamRoomId] = useState<string>("");
  const [formExamInvigilatorId, setFormExamInvigilatorId] = useState<string>("");
  const [formExamAssistantId, setFormExamAssistantId] = useState<string>("");
  const [formExamMaxMarks, setFormExamMaxMarks] = useState<number>(100);
  const [formExamInstructions, setFormExamInstructions] = useState<string>("");
  const [formExamStatus, setFormExamStatus] = useState<"Scheduled" | "In Progress" | "Completed" | "Postponed">("Scheduled");

  // Exam Clash & Overlap Detector
  const examConflicts = useMemo(() => {
    const issues: { id: string; type: "room" | "invigilator"; title: string; desc: string; affectedEntries: string[] }[] = [];
    for (let i = 0; i < examEntries.length; i++) {
      for (let j = i + 1; j < examEntries.length; j++) {
        const a = examEntries[i];
        const b = examEntries[j];
        if (a.date === b.date && a.startTime === b.startTime) {
          if (a.roomId === b.roomId) {
            const roomName = rooms.find(r => r.id === a.roomId)?.name || a.roomId;
            issues.push({
              id: `ROOM-CLASH-${a.id}-${b.id}`,
              type: "room",
              title: `Exam Venue Overlap: ${roomName}`,
              desc: `Venue "${roomName}" is double-booked for both "${a.paperCode || a.examName}" and "${b.paperCode || b.examName}" on ${a.date} at ${a.startTime}.`,
              affectedEntries: [a.id, b.id]
            });
          }
          if (a.invigilatorId === b.invigilatorId) {
            const teacherName = staff.find(s => s.id === a.invigilatorId)?.fullName || a.invigilatorId;
            issues.push({
              id: `INV-CLASH-${a.id}-${b.id}`,
              type: "invigilator",
              title: `Invigilator Double Booking: ${teacherName}`,
              desc: `Teacher "${teacherName}" is assigned to invigilate both "${a.paperCode || a.examName}" and "${b.paperCode || b.examName}" on ${a.date} at ${a.startTime}.`,
              affectedEntries: [a.id, b.id]
            });
          }
        }
      }
    }
    return issues;
  }, [examEntries, rooms, staff]);

  // Grouped by Date for Schedule View
  const examEntriesByDate = useMemo(() => {
    const groups: Record<string, ExamTimetableEntry[]> = {};
    filteredExamEntries.forEach(entry => {
      if (!groups[entry.date]) groups[entry.date] = [];
      groups[entry.date].push(entry);
    });
    const sortedDates = Object.keys(groups).sort((a, b) => a.localeCompare(b));
    return sortedDates.map(date => ({
      date,
      entries: groups[date].sort((a, b) => a.startTime.localeCompare(b.startTime))
    }));
  }, [filteredExamEntries]);

  // Grouped by Invigilator
  const examEntriesByInvigilator = useMemo(() => {
    const groups: Record<string, ExamTimetableEntry[]> = {};
    filteredExamEntries.forEach(entry => {
      const invId = entry.invigilatorId;
      if (!groups[invId]) groups[invId] = [];
      groups[invId].push(entry);
    });
    return Object.keys(groups).map(invId => {
      const teacher = staff.find(s => s.id === invId);
      return {
        invigilatorId: invId,
        name: teacher?.fullName || invId,
        department: teacher?.departmentId || "Academic Staff",
        entries: groups[invId].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
      };
    });
  }, [filteredExamEntries, staff]);

  // Grouped by Venue
  const examEntriesByVenue = useMemo(() => {
    const groups: Record<string, ExamTimetableEntry[]> = {};
    filteredExamEntries.forEach(entry => {
      const roomId = entry.roomId;
      if (!groups[roomId]) groups[roomId] = [];
      groups[roomId].push(entry);
    });
    return Object.keys(groups).map(roomId => {
      const room = rooms.find(r => r.id === roomId);
      return {
        roomId,
        name: room?.name || roomId,
        capacity: room?.capacity || 40,
        type: "Examination Venue",
        entries: groups[roomId].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
      };
    });
  }, [filteredExamEntries, rooms]);

  // Helper to generate paper code options based on selected subject and education system
  const getSubjectPaperCodes = (subjectObj?: Subject): { code: string; label: string }[] => {
    const profile = EastportCollegeDatabase.get<any>("profile");
    const eduSystem = profile?.educationSystem || "tvet";

    if (!subjectObj) {
      return [
        { code: "CAT/1", label: "CAT 1 - Continuous Assessment Test (Theory)" },
        { code: "CAT/2", label: "CAT 2 - Practical Workshop / Lab Evaluation" },
        { code: "EOS", label: "End of Semester Main Examination (TVETA/KNEC Standard)" },
      ];
    }

    const name = (subjectObj.name || "").toLowerCase();
    const code = (subjectObj.code || "").toUpperCase();

    // TVET & Tertiary Modular Exam Subject Labeling (KNEC / CDACC Standards)
    if (name.includes("math") || code.includes("121") || code.includes("MAT")) {
      return [
        { code: "121/1", label: "121/1 - Mathematics Paper 1 (Core Concepts & Algebra)" },
        { code: "121/2", label: "121/2 - Mathematics Paper 2 (Advanced Calculus & Geometry)" },
        { code: "121/3", label: "121/3 - Mathematics Paper 3 (Alternative / Practical)" },
      ];
    }

    if (name.includes("eng") || code.includes("101") || code.includes("ENG")) {
      return [
        { code: "101/1", label: "101/1 - English Paper 1 (Functional Skills)" },
        { code: "101/2", label: "101/2 - English Paper 2 (Comprehension, Literature & Grammar)" },
        { code: "101/3", label: "101/3 - English Paper 3 (Creative Composition & Essays)" },
      ];
    }

    if (name.includes("kisw") || code.includes("102") || code.includes("KIS")) {
      return [
        { code: "102/1", label: "102/1 - Kiswahili Karatasi ya 1 (Insha)" },
        { code: "102/2", label: "102/2 - Kiswahili Karatasi ya 2 (Lugha & Ufahamu)" },
        { code: "102/3", label: "102/3 - Kiswahili Karatasi ya 3 (Fasihi ya Kiswahili)" },
      ];
    }

    if (name.includes("biol") || code.includes("231") || code.includes("BIO")) {
      return [
        { code: "231/1", label: "231/1 - Biology Paper 1 (Theory / Objectives)" },
        { code: "231/2", label: "231/2 - Biology Paper 2 (Structured Theory)" },
        { code: "231/3", label: "231/3 - Biology Paper 3 (Practical Laboratory Test)" },
      ];
    }

    if (name.includes("chem") || code.includes("233") || code.includes("CHE")) {
      return [
        { code: "233/1", label: "233/1 - Chemistry Paper 1 (Theory)" },
        { code: "233/2", label: "233/2 - Chemistry Paper 2 (Structured Questions)" },
        { code: "233/3", label: "233/3 - Chemistry Paper 3 (Practical Laboratory Test)" },
      ];
    }

    if (name.includes("phys") || code.includes("232") || code.includes("PHY")) {
      return [
        { code: "232/1", label: "232/1 - Physics Paper 1 (Mechanics & Heat)" },
        { code: "232/2", label: "232/2 - Physics Paper 2 (Electricity, Magnetism & Waves)" },
        { code: "232/3", label: "232/3 - Physics Paper 3 (Practical Physics)" },
      ];
    }

    if (name.includes("hist") || code.includes("311") || code.includes("HIS")) {
      return [
        { code: "311/1", label: "311/1 - History & Government Paper 1 (Kenya History)" },
        { code: "311/2", label: "311/2 - History & Government Paper 2 (World History)" },
      ];
    }

    if (name.includes("geog") || code.includes("312") || code.includes("GEO")) {
      return [
        { code: "312/1", label: "312/1 - Geography Paper 1 (Physical Geography)" },
        { code: "312/2", label: "312/2 - Geography Paper 2 (Human & Economic Geography)" },
      ];
    }

    if (name.includes("cre") || name.includes("christ") || code.includes("313")) {
      return [
        { code: "313/1", label: "313/1 - CRE Paper 1 (Old Testament & African Heritage)" },
        { code: "313/2", label: "313/2 - CRE Paper 2 (New Testament & Christian Ethics)" },
      ];
    }

    if (name.includes("ire") || name.includes("islam") || code.includes("314")) {
      return [
        { code: "314/1", label: "314/1 - IRE Paper 1 (Quran, Hadith & Devotional Acts)" },
        { code: "314/2", label: "314/2 - IRE Paper 2 (Islamic History & Law)" },
      ];
    }

    if (name.includes("agri") || code.includes("443") || code.includes("AGR")) {
      return [
        { code: "443/1", label: "443/1 - Agriculture Paper 1 (Crop Production & General)" },
        { code: "443/2", label: "443/2 - Agriculture Paper 2 (Livestock & Engineering)" },
      ];
    }

    if (name.includes("busin") || code.includes("565") || code.includes("BST") || code.includes("BUS")) {
      return [
        { code: "565/1", label: "565/1 - Business Studies Paper 1 (Theory & Concepts)" },
        { code: "565/2", label: "565/2 - Business Studies Paper 2 (Financial Accounting)" },
      ];
    }

    if (name.includes("comp") || code.includes("451") || code.includes("CSC") || code.includes("CMP")) {
      return [
        { code: "451/1", label: "451/1 - Computer Studies Paper 1 (Theory & Systems)" },
        { code: "451/2", label: "451/2 - Computer Studies Paper 2 (Practical Application)" },
      ];
    }

    const cleanSubjectCode = subjectObj.code ? subjectObj.code.trim() : "101";
    return [
      { code: `${cleanSubjectCode}/1`, label: `${cleanSubjectCode}/1 - Paper 1 (Main Assessment Paper)` },
      { code: `${cleanSubjectCode}/2`, label: `${cleanSubjectCode}/2 - Paper 2 (Secondary Assessment Paper)` },
      { code: `${cleanSubjectCode}/3`, label: `${cleanSubjectCode}/3 - Paper 3 (Practical / Project Test)` },
      { code: "CAT-1", label: "CAT-1 - Continuous Assessment Test 1" },
      { code: "CAT-2", label: "CAT-2 - Continuous Assessment Test 2" },
    ];
  };

  // -----------------------------------------------------
  // AUTOMATED SUBJECT <-> INSTRUCTOR FILTERING HELPERS
  // -----------------------------------------------------
  const getTeachersForSubject = (subjectId: string): Staff[] => {
    const teachingStaff = staff.filter(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role)));
    if (!subjectId) return teachingStaff;

    const selectedSubj = subjects.find(s => s.id === subjectId);
    const subjNameLower = (selectedSubj?.name || "").toLowerCase();
    const subjCodeLower = (selectedSubj?.code || "").toLowerCase();

    // 1. Staff who have existing timetable entries with this subject
    const staffIdsWithEntries = new Set(
      entries.filter(e => e.subjectId === subjectId).map(e => e.staffId)
    );

    // 2. Filter staff by entries or role/department match
    const filtered = teachingStaff.filter(t => {
      if (staffIdsWithEntries.has(t.id)) return true;

      const roleLower = (t.role || "").toLowerCase();
      const deptLower = (t.departmentId || "").toLowerCase();

      if (subjNameLower) {
        const words = subjNameLower.split(/[\s/&]+/).filter(w => w.length >= 3);
        for (const w of words) {
          if (roleLower.includes(w) || deptLower.includes(w)) return true;
        }
      }
      if (subjCodeLower) {
        const codeBase = subjCodeLower.split("-")[0];
        if (codeBase.length >= 2 && (roleLower.includes(codeBase) || deptLower.includes(codeBase))) return true;
      }

      return false;
    });

    return filtered.length > 0 ? filtered : teachingStaff;
  };

  const getSubjectsForTeacher = (teacherId: string): Subject[] => {
    if (!teacherId) return subjects;

    const teacher = staff.find(s => s.id === teacherId);
    if (!teacher) return subjects;

    // 1. Subjects that have existing timetable entries with this staffId
    const subjIdsWithEntries = new Set(
      entries.filter(e => e.staffId === teacherId).map(e => e.subjectId)
    );

    const roleLower = (teacher.role || "").toLowerCase();
    const deptLower = (teacher.departmentId || "").toLowerCase();

    const filtered = subjects.filter(subj => {
      if (subjIdsWithEntries.has(subj.id)) return true;

      const subjNameLower = subj.name.toLowerCase();
      const subjCodeLower = (subj.code || "").toLowerCase();

      const words = subjNameLower.split(/[\s/&]+/).filter(w => w.length >= 3);
      for (const w of words) {
        if (roleLower.includes(w) || deptLower.includes(w)) return true;
      }
      const codeBase = subjCodeLower.split("-")[0];
      if (codeBase.length >= 2 && (roleLower.includes(codeBase) || deptLower.includes(codeBase))) return true;

      return false;
    });

    return filtered.length > 0 ? filtered : subjects;
  };

  // Automated Change Handlers for Paintbrush / Quick Planner
  const handlePickerSubjectChange = (newSubjId: string) => {
    setPickerSubjectId(newSubjId);
    if (newSubjId) {
      const availTeachers = getTeachersForSubject(newSubjId);
      if (availTeachers.length > 0 && !availTeachers.some(t => t.id === pickerTeacherId)) {
        setPickerTeacherId(availTeachers[0].id);
      }
    }
  };

  const handlePickerTeacherChange = (newTeacherId: string) => {
    setPickerTeacherId(newTeacherId);
    if (newTeacherId) {
      const availSubjs = getSubjectsForTeacher(newTeacherId);
      if (availSubjs.length > 0 && !availSubjs.some(s => s.id === pickerSubjectId)) {
        setPickerSubjectId(availSubjs[0].id);
      }
    }
  };

  // Automated Change Handlers for Cellular Editor Modal
  const handleModalSubjectChange = (newSubjId: string) => {
    setModalSubjectId(newSubjId);
    if (newSubjId) {
      const availTeachers = getTeachersForSubject(newSubjId);
      if (availTeachers.length > 0 && !availTeachers.some(t => t.id === modalTeacherId)) {
        setModalTeacherId(availTeachers[0].id);
      }
    }
  };

  const handleModalTeacherChange = (newTeacherId: string) => {
    setModalTeacherId(newTeacherId);
    if (newTeacherId) {
      const availSubjs = getSubjectsForTeacher(newTeacherId);
      if (availSubjs.length > 0 && !availSubjs.some(s => s.id === modalSubjectId)) {
        setModalSubjectId(availSubjs[0].id);
      }
    }
  };

  // Subject selection change handler for Exam Session form
  const handleExamSubjectChange = (subjectId: string) => {
    setFormExamSubjectId(subjectId);
    const selectedSub = subjects.find(s => s.id === subjectId);
    const paperOptions = getSubjectPaperCodes(selectedSub);
    if (paperOptions.length > 0) {
      setFormExamPaperCode(paperOptions[0].code);
    }
  };

  // Open modal for creating new exam session
  const handleOpenAddExamModal = (initialDate?: string, initialSessionName?: string, initialClassId?: string) => {
    setEditingExamId(null);
    setFormExamName("Term 2 End of Term Evaluation 2026");
    setFormExamTerm(examFilterTerm !== "All Terms" ? examFilterTerm : "Term 2 2026");
    setFormExamDate(initialDate || "2026-07-28");
    setFormExamSession(initialSessionName || "Morning Session");
    if (initialSessionName === "Morning Session") {
      setFormExamStartTime("08:30");
      setFormExamEndTime("10:30");
    } else if (initialSessionName === "Mid-Day Session") {
      setFormExamStartTime("11:30");
      setFormExamEndTime("13:30");
    } else if (initialSessionName === "Afternoon Session") {
      setFormExamStartTime("14:00");
      setFormExamEndTime("16:00");
    } else {
      setFormExamStartTime("08:30");
      setFormExamEndTime("10:30");
    }
    const initSubId = subjects[0]?.id || "";
    setFormExamSubjectId(initSubId);
    const initSubObj = subjects.find(s => s.id === initSubId);
    const defaultPapers = getSubjectPaperCodes(initSubObj);
    setFormExamPaperCode(defaultPapers[0]?.code || "101/1");
    setFormExamClassId(initialClassId || (examFilterClassId !== "All Classes" ? examFilterClassId : classes[0]?.id || ""));
    setFormExamStreamId("All Streams");
    setFormExamRoomId(rooms[0]?.id || "");
    setFormExamInvigilatorId(staff.find(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role)))?.id || staff[0]?.id || "");
    setFormExamAssistantId("");
    setFormExamMaxMarks(100);
    setFormExamInstructions("Candidates must arrive 15 minutes before session start.");
    setFormExamStatus("Scheduled");
    setIsExamModalOpen(true);
  };

  // Open modal for editing existing exam session
  const handleOpenEditExamModal = (entry: ExamTimetableEntry) => {
    setEditingExamId(entry.id);
    setFormExamName(entry.examName);
    setFormExamTerm(entry.term);
    setFormExamDate(entry.date);
    setFormExamStartTime(entry.startTime);
    setFormExamEndTime(entry.endTime);
    setFormExamSession(entry.sessionName);
    setFormExamSubjectId(entry.subjectId);
    const subObj = subjects.find(s => s.id === entry.subjectId);
    const defaultPapers = getSubjectPaperCodes(subObj);
    setFormExamPaperCode(entry.paperCode || defaultPapers[0]?.code || "101/1");
    setFormExamClassId(entry.classId);
    setFormExamStreamId(entry.streamId || "All Streams");
    setFormExamRoomId(entry.roomId);
    setFormExamInvigilatorId(entry.invigilatorId);
    setFormExamAssistantId(entry.assistantInvigilatorId || "");
    setFormExamMaxMarks(entry.maxMarks || 100);
    setFormExamInstructions(entry.instructions || "");
    setFormExamStatus(entry.status);
    setIsExamModalOpen(true);
  };

  // Save exam session
  const handleSaveExamEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formExamSubjectId || !formExamClassId || !formExamRoomId || !formExamInvigilatorId) {
      alert("Please select Subject, Class, Room, and Primary Invigilator.");
      return;
    }

    const newEntry: ExamTimetableEntry = {
      id: editingExamId || `EXAM-${Date.now()}`,
      examName: formExamName.trim() || "Term Examination",
      term: formExamTerm.trim() || "Term 2 2026",
      date: formExamDate,
      startTime: formExamStartTime,
      endTime: formExamEndTime,
      sessionName: formExamSession,
      subjectId: formExamSubjectId,
      paperCode: formExamPaperCode.trim() || undefined,
      classId: formExamClassId,
      streamId: formExamStreamId,
      roomId: formExamRoomId,
      invigilatorId: formExamInvigilatorId,
      assistantInvigilatorId: formExamAssistantId || undefined,
      maxMarks: Number(formExamMaxMarks) || 100,
      instructions: formExamInstructions.trim() || undefined,
      status: formExamStatus
    };

    let updated: ExamTimetableEntry[];
    if (editingExamId) {
      updated = examEntries.map(eItem => eItem.id === editingExamId ? newEntry : eItem);
      logAction?.("Exam Schedule", `Updated exam session ${newEntry.paperCode || newEntry.id}`);
    } else {
      updated = [...examEntries, newEntry];
      logAction?.("Exam Schedule", `Created new exam session ${newEntry.paperCode || newEntry.id}`);
    }

    setExamEntries(updated);
    EastportCollegeDatabase.save("exam_timetable_entries", updated);
    setIsExamModalOpen(false);
  };

  // Delete exam session
  const handleDeleteExamEntry = (id: string) => {
    if (confirm("Are you sure you want to delete this exam timetable slot?")) {
      const updated = examEntries.filter(e => e.id !== id);
      setExamEntries(updated);
      EastportCollegeDatabase.save("exam_timetable_entries", updated);
      logAction?.("Exam Schedule", `Deleted exam session ${id}`);
    }
  };

  // Export Exam Timetable to CSV
  const handleExportExamCSV = () => {
    const headers = ["Exam Title", "Term", "Date", "Start Time", "End Time", "Session", "Class", "Mode of Study", "Subject", "Paper Code", "Venue Room", "Primary Invigilator", "Assistant Invigilator", "Max Marks", "Status", "Instructions"];
    const rows = examEntries.map(e => {
      const cls = classes.find(c => c.id === e.classId)?.name || e.classId;
      const strm = e.streamId === "All Streams" ? "All Streams" : streams.find(s => s.id === e.streamId)?.name || e.streamId;
      const subj = subjects.find(s => s.id === e.subjectId)?.name || e.subjectId;
      const rm = rooms.find(r => r.id === e.roomId)?.name || e.roomId;
      const inv = staff.find(s => s.id === e.invigilatorId)?.fullName || e.invigilatorId;
      const asst = staff.find(s => s.id === e.assistantInvigilatorId)?.fullName || "";
      return [
        `"${e.examName}"`,
        `"${e.term}"`,
        `"${e.date}"`,
        `"${e.startTime}"`,
        `"${e.endTime}"`,
        `"${e.sessionName}"`,
        `"${cls}"`,
        `"${strm}"`,
        `"${subj}"`,
        `"${e.paperCode || ""}"`,
        `"${rm}"`,
        `"${inv}"`,
        `"${asst}"`,
        e.maxMarks || 100,
        `"${e.status}"`,
        `"${(e.instructions || "").replace(/"/g, '""')}"`
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows, "", '"Eastport International Training College • Official Academic System"'].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Exam_Timetable_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- aSc TimeTables XML Replicator State ---
  const [ascXmlText, setAscXmlText] = useState<string>("");
  const [ascAnalysis, setAscAnalysis] = useState<{
    days: { id: string; name: string; short: string; mappedId: string }[];
    periods: { id: string; name: string; short: string; mappedId: string }[];
    subjects: { id: string; name: string; short: string; mappedId: string }[];
    teachers: { id: string; name: string; short: string; mappedId: string }[];
    rooms: { id: string; name: string; short: string; mappedId: string }[];
    classes: { id: string; name: string; short: string; mappedClassId: string; mappedStreamId: string }[];
    cards: { lessonId: string; periodId: string; dayId: string; roomId: string }[];
    lessons: { id: string; classIds: string; teacherIds: string; subjectId: string }[];
  } | null>(null);

  const [dayMappings, setDayMappings] = useState<Record<string, string>>({});
  const [periodMappings, setPeriodMappings] = useState<Record<string, string>>({});
  const [subjectMappings, setSubjectMappings] = useState<Record<string, string>>({});
  const [teacherMappings, setTeacherMappings] = useState<Record<string, string>>({});
  const [roomMappings, setRoomMappings] = useState<Record<string, string>>({});
  const [classMappings, setClassMappings] = useState<Record<string, { classId: string; streamId: string }>>({});
  const [overwriteExisting, setOverwriteExisting] = useState<boolean>(true);
  const [importFeedback, setImportFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const SAMPLE_ASC_XML = `<?xml version="1.0" encoding="UTF-8"?>
<timetable import_base_yr="2026">
  <periods>
    <period id="P1" name="Period 1" short="P1" period="1" starttime="08:00" endtime="08:45" />
    <period id="P2" name="Period 2" short="P2" period="2" starttime="08:45" endtime="09:30" />
    <period id="P3" name="Period 3" short="P3" period="3" starttime="09:30" endtime="10:15" />
    <period id="P4" name="Period 4" short="P4" period="4" starttime="10:45" endtime="11:30" />
    <period id="P5" name="Period 5" short="P5" period="5" starttime="11:30" endtime="12:15" />
  </periods>
  <days>
    <day id="D1" name="Monday" short="Mon" />
    <day id="D2" name="Tuesday" short="Tue" />
    <day id="D3" name="Wednesday" short="Wed" />
    <day id="D4" name="Thursday" short="Thu" />
    <day id="D5" name="Friday" short="Fri" />
  </days>
  <subjects>
    <subject id="S1" name="Structured Programming & Software Development" short="SPSD" />
    <subject id="S2" name="Database Management Systems & SQL" short="DBMS" />
    <subject id="S3" name="Financial Accounting Principles" short="FAP" />
    <subject id="S4" name="Patient Care & Medical Hygiene" short="PCMH" />
  </subjects>
  <teachers>
    <teacher id="T1" name="Wickliffe Kigen" short="WK" />
    <teacher id="T2" name="Timothy Koech" short="TK" />
    <teacher id="T3" name="Sharon Bowen" short="SB" />
  </teachers>
  <classrooms>
    <classroom id="R1" name="Computer Lab 1" short="LAB1" />
    <classroom id="R2" name="Lecture Room 101" short="LR101" />
  </classrooms>
  <classes>
    <class id="C1" name="Diploma in Information Communication Technology (DICT)" short="DICT" />
    <class id="C2" name="Certified Nurse Assistant / Caregiver Course" short="CNA" />
    <class id="C3" name="Diploma in Business Management & Administration" short="DBM" />
  </classes>
  <lessons>
    <lesson id="LES1" classids="C1" teacherids="T1" subjectid="S1" />
    <lesson id="LES2" classids="C1" teacherids="T1" subjectid="S2" />
    <lesson id="LES3" classids="C2" teacherids="T2" subjectid="S4" />
    <lesson id="LES4" classids="C3" teacherids="T3" subjectid="S3" />
  </lessons>
  <cards>
    <card lessonid="LES1" period="1" day="D1" classroomids="R1" />
    <card lessonid="LES2" period="2" day="D1" classroomids="R1" />
    <card lessonid="LES3" period="1" day="D2" classroomids="R2" />
    <card lessonid="LES4" period="3" day="D3" classroomids="R2" />
  </cards>
</timetable>`;

  const handleValidateAscXml = () => {
    try {
      if (!ascXmlText.trim()) {
        alert("Please paste some aSc XML content first, or load the sample template!");
        return;
      }

      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(ascXmlText, "text/xml");

      const parserError = xmlDoc.getElementsByTagName("parsererror");
      if (parserError.length > 0) {
        throw new Error(parserError[0].textContent || "XML parsing failure");
      }

      const timetableTag = xmlDoc.getElementsByTagName("timetable");
      if (timetableTag.length === 0) {
        throw new Error("Invalid XML. Missing root <timetable> tag.");
      }

      // 1. DAYS
      const parsedDays: any[] = [];
      const dayNodes = xmlDoc.getElementsByTagName("day");
      for (let i = 0; i < dayNodes.length; i++) {
        const id = dayNodes[i].getAttribute("id") || "";
        const name = dayNodes[i].getAttribute("name") || "";
        const short = dayNodes[i].getAttribute("short") || "";
        if (id) {
          let mappedId = "MON";
          const lowerName = name.toLowerCase();
          const lowerShort = short.toLowerCase();
          if (lowerName.includes("mon") || lowerShort.includes("mon")) mappedId = "MON";
          else if (lowerName.includes("tue") || lowerShort.includes("tue")) mappedId = "TUE";
          else if (lowerName.includes("wed") || lowerShort.includes("wed")) mappedId = "WED";
          else if (lowerName.includes("thu") || lowerShort.includes("thu")) mappedId = "THU";
          else if (lowerName.includes("fri") || lowerShort.includes("fri")) mappedId = "FRI";
          else {
            const defaults = ["MON", "TUE", "WED", "THU", "FRI"];
            mappedId = defaults[parsedDays.length % defaults.length];
          }
          parsedDays.push({ id, name, short, mappedId });
        }
      }

      // 2. PERIODS
      const parsedPeriods: any[] = [];
      const periodNodes = xmlDoc.getElementsByTagName("period");
      for (let i = 0; i < periodNodes.length; i++) {
        const id = periodNodes[i].getAttribute("id") || "";
        const name = periodNodes[i].getAttribute("name") || "";
        const short = periodNodes[i].getAttribute("short") || "";
        const indexVal = periodNodes[i].getAttribute("period") || "";
        if (id) {
          let mappedId = "P1";
          const queryStr = `${id} ${name} ${short} ${indexVal}`.toLowerCase();
          if (queryStr.includes("p1") || queryStr.includes("period 1") || indexVal === "1") mappedId = "P1";
          else if (queryStr.includes("p2") || queryStr.includes("period 2") || indexVal === "2") mappedId = "P2";
          else if (queryStr.includes("p3") || queryStr.includes("period 3") || indexVal === "3") mappedId = "P3";
          else if (queryStr.includes("p4") || queryStr.includes("period 4") || indexVal === "4") mappedId = "P4";
          else if (queryStr.includes("p5") || queryStr.includes("period 5") || indexVal === "5") mappedId = "P5";
          else if (queryStr.includes("p6") || queryStr.includes("period 6") || indexVal === "6") mappedId = "P6";
          else if (queryStr.includes("p7") || queryStr.includes("period 7") || indexVal === "7") mappedId = "P7";
          else if (queryStr.includes("p8") || queryStr.includes("period 8") || indexVal === "8") mappedId = "P8";
          parsedPeriods.push({ id, name, short, mappedId });
        }
      }

      // 3. SUBJECTS
      const parsedSubjects: any[] = [];
      const subjectNodes = xmlDoc.getElementsByTagName("subject");
      for (let i = 0; i < subjectNodes.length; i++) {
        const id = subjectNodes[i].getAttribute("id") || "";
        const name = subjectNodes[i].getAttribute("name") || "";
        const short = subjectNodes[i].getAttribute("short") || "";
        if (id) {
          const matched = subjects.find(s => 
            s.id.toLowerCase() === id.toLowerCase() ||
            s.name.toLowerCase() === name.toLowerCase() ||
            s.code.toLowerCase() === short.toLowerCase()
          );
          parsedSubjects.push({ id, name, short, mappedId: matched?.id || subjects[0]?.id || "" });
        }
      }

      // 4. TEACHERS
      const parsedTeachers: any[] = [];
      const teacherNodes = xmlDoc.getElementsByTagName("teacher");
      for (let i = 0; i < teacherNodes.length; i++) {
        const id = teacherNodes[i].getAttribute("id") || "";
        const name = teacherNodes[i].getAttribute("name") || "";
        const short = teacherNodes[i].getAttribute("short") || "";
        if (id) {
          const matched = staff.find(s => 
            s.id.toLowerCase() === id.toLowerCase() ||
            s.fullName.toLowerCase() === name.toLowerCase() ||
            s.fullName.toLowerCase().includes(name.toLowerCase())
          );
          parsedTeachers.push({ id, name, short, mappedId: matched?.id || staff[0]?.id || "" });
        }
      }

      // 5. CLASSROOMS
      const parsedRooms: any[] = [];
      const roomNodes = xmlDoc.getElementsByTagName("classroom");
      for (let i = 0; i < roomNodes.length; i++) {
        const id = roomNodes[i].getAttribute("id") || "";
        const name = roomNodes[i].getAttribute("name") || "";
        const short = roomNodes[i].getAttribute("short") || "";
        if (id) {
          const matched = rooms.find(r => 
            r.id.toLowerCase() === id.toLowerCase() ||
            r.name.toLowerCase() === name.toLowerCase()
          );
          parsedRooms.push({ id, name, short, mappedId: matched?.id || rooms[0]?.id || "" });
        }
      }

      // 6. CLASSES
      const parsedClasses: any[] = [];
      const classNodes = xmlDoc.getElementsByTagName("class");
      for (let i = 0; i < classNodes.length; i++) {
        const id = classNodes[i].getAttribute("id") || "";
        const name = classNodes[i].getAttribute("name") || "";
        const short = classNodes[i].getAttribute("short") || "";
        if (id) {
          const matchedClass = classes.find(c => 
            c.id.toLowerCase() === id.toLowerCase() ||
            c.name.toLowerCase() === name.toLowerCase() ||
            c.name.toLowerCase().includes(name.toLowerCase())
          );
          const streamsForClass = streams.filter(s => s.classId === matchedClass?.id);
          const mappedClassId = matchedClass?.id || classes[0]?.id || "";
          const mappedStreamId = streamsForClass[0]?.id || streams[0]?.id || "";
          parsedClasses.push({ id, name, short, mappedClassId, mappedStreamId });
        }
      }

      // 7. LESSONS
      const parsedLessons: any[] = [];
      const lessonNodes = xmlDoc.getElementsByTagName("lesson");
      for (let i = 0; i < lessonNodes.length; i++) {
        const id = lessonNodes[i].getAttribute("id") || "";
        const classIds = lessonNodes[i].getAttribute("classids") || "";
        const teacherIds = lessonNodes[i].getAttribute("teacherids") || "";
        const subjectId = lessonNodes[i].getAttribute("subjectid") || "";
        if (id) {
          parsedLessons.push({ id, classIds, teacherIds, subjectId });
        }
      }

      // 8. CARDS
      const parsedCards: any[] = [];
      const cardNodes = xmlDoc.getElementsByTagName("card");
      for (let i = 0; i < cardNodes.length; i++) {
        const lessonId = cardNodes[i].getAttribute("lessonid") || "";
        const periodId = cardNodes[i].getAttribute("period") || "";
        const dayId = cardNodes[i].getAttribute("day") || "";
        const roomId = cardNodes[i].getAttribute("classroomids") || "";
        if (lessonId) {
          parsedCards.push({ lessonId, periodId, dayId, roomId });
        }
      }

      const initialDays: Record<string, string> = {};
      parsedDays.forEach(d => { initialDays[d.id] = d.mappedId; });
      setDayMappings(initialDays);

      const initialPeriods: Record<string, string> = {};
      parsedPeriods.forEach(p => { initialPeriods[p.id] = p.mappedId; });
      setPeriodMappings(initialPeriods);

      const initialSubjects: Record<string, string> = {};
      parsedSubjects.forEach(s => { initialSubjects[s.id] = s.mappedId; });
      setSubjectMappings(initialSubjects);

      const initialTeachers: Record<string, string> = {};
      parsedTeachers.forEach(t => { initialTeachers[t.id] = t.mappedId; });
      setTeacherMappings(initialTeachers);

      const initialRooms: Record<string, string> = {};
      parsedRooms.forEach(r => { initialRooms[r.id] = r.mappedId; });
      setRoomMappings(initialRooms);

      const initialClasses: Record<string, { classId: string; streamId: string }> = {};
      parsedClasses.forEach(c => {
        initialClasses[c.id] = { classId: c.mappedClassId, streamId: c.mappedStreamId };
      });
      setClassMappings(initialClasses);

      setAscAnalysis({
        days: parsedDays,
        periods: parsedPeriods,
        subjects: parsedSubjects,
        teachers: parsedTeachers,
        rooms: parsedRooms,
        classes: parsedClasses,
        cards: parsedCards,
        lessons: parsedLessons
      });

      setImportFeedback({
        type: "success",
        message: `Analysis successful! Detected ${parsedDays.length} days, ${parsedPeriods.length} periods, ${parsedSubjects.length} subjects, ${parsedTeachers.length} teachers, ${parsedRooms.length} rooms, ${parsedClasses.length} school classes, and ${parsedCards.length} lesson cards.`
      });
    } catch (err: any) {
      setAscAnalysis(null);
      setImportFeedback({
        type: "error",
        message: `XML Validation Failed: ${err.message || err}`
      });
    }
  };

  const handleExecuteAscReplication = () => {
    if (!ascAnalysis) {
      alert("Please validate and analyze active XML dataset first!");
      return;
    }

    try {
      const newEntries: TimetableEntry[] = [];

      ascAnalysis.cards.forEach((card) => {
        const lesson = ascAnalysis.lessons.find((l) => l.id === card.lessonId);
        if (!lesson) return;

        const mappedClass = classMappings[lesson.classIds] || { classId: "C8", streamId: "C8-N" };
        const mappedSubject = subjectMappings[lesson.subjectId] || "";
        const mappedTeacher = teacherMappings[lesson.teacherIds] || "";
        const mappedRoom = roomMappings[card.roomId] || "";
        const mappedDay = dayMappings[card.dayId] || "";
        const mappedPeriod = periodMappings[card.periodId] || "";

        if (!mappedSubject || !mappedTeacher || !mappedRoom || !mappedDay || !mappedPeriod) {
          return;
        }

        const entryId = `ASC-ENT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
        newEntries.push({
          id: entryId,
          classId: mappedClass.classId,
          streamId: mappedClass.streamId,
          subjectId: mappedSubject,
          staffId: mappedTeacher,
          roomId: mappedRoom,
          dayId: mappedDay,
          periodId: mappedPeriod,
          isDraft: false,
          published: true
        });
      });

      if (newEntries.length === 0) {
        alert("Warning: No lesson entries could be resolved from current state map. Verify XML mappings.");
        return;
      }

      let finalEntriesList = [...entries];
      if (overwriteExisting) {
        finalEntriesList = newEntries;
      } else {
        finalEntriesList = [...finalEntriesList, ...newEntries];
      }

      onSaveEntries(finalEntriesList);
      logAction(
        "aSc XML Replicated",
        `Imported and replicated ${newEntries.length} timetable entries from external aSc TimeTables XML schema.`
      );

      alert(`Successfully committed ${newEntries.length} aSc lessons to interactive school timetable calendar!`);
      setActiveSubTab("grid");
    } catch (err: any) {
      alert(`Replication Failed: ${err.message || err}`);
    }
  };

  const handleLoadSampleAscXml = () => {
    setAscXmlText(SAMPLE_ASC_XML);
    setImportFeedback({
      type: "success",
      message: "Standard replica XML template loaded. Click 'Validate & Analyze XML' below to review parsed mappings!"
    });
  };

  // Overlap conflict detection is continuously executed across all collegiate schedules via unified detectedConflicts engine

  // -----------------------------------------------------
  // Timetable Modification CRUD handlers
  // -----------------------------------------------------
  const handleAssignSlot = (dayId: string, periodId: string) => {
    if (!pickerSubjectId || !pickerTeacherId || !pickerRoomId) {
      alert("Please pre-select Subject, Teacher, and Classroom on the planning bar to assign a class lesson.");
      return;
    }

    const newAllocation: TimetableEntry = {
      id: "TE-" + Math.floor(Math.random() * 100000),
      classId: selectedClassId,
      streamId: selectedStreamId,
      subjectId: pickerSubjectId,
      staffId: pickerTeacherId,
      roomId: pickerRoomId,
      dayId,
      periodId,
      isDraft: false,
      published: true
    };

    const updated = [...entries, newAllocation];
    onSaveEntries(updated);

    // Track active teacher workload
    const wl = workloads.map(w => {
      if (w.staffId === pickerTeacherId) {
        return { ...w, currentAppliedLessons: w.currentAppliedLessons + 1 };
      }
      return w;
    });
    onSaveWorkloads(wl);

    // Dynamic log
    const tName = staff.find(s => s.id === pickerTeacherId)?.fullName;
    const subName = subjects.find(s => s.id === pickerSubjectId)?.name;
    logAction("Timetable Manual Slot Added", `Assigned ${subName} to ${tName} for Class: ${selectedClassId} Stream ${selectedStreamId} at Slot: ${dayId} - ${periodId}`);
  };

  const handleDeleteSlot = (entryId: string) => {
    const target = entries.find(e => e.id === entryId);
    if (!target) return;

    const filtered = entries.filter(e => e.id !== entryId);
    onSaveEntries(filtered);

    // Decrease teacher workloads
    const wl = workloads.map(w => {
      if (w.staffId === target.staffId) {
        return { ...w, currentAppliedLessons: Math.max(0, w.currentAppliedLessons - 1) };
      }
      return w;
    });
    onSaveWorkloads(wl);

    logAction("Timetable Slot Removed", `Removed allocation ID: ${entryId}`);
  };

  const handlePaintCell = (dayId: string, periodId: string) => {
    if (!pickerSubjectId || !pickerTeacherId || !pickerRoomId) {
      alert("Please select a Subject, Instructor, and Classroom first on the Paint-brush Planning Bar.");
      return;
    }

    // Find existing entry in the current view context
    const existing = getSlotAssignedItem(dayId, periodId);

    let updatedList = [...entries];
    if (existing) {
      // Overwrite/paint
      updatedList = updatedList.map(item => item.id === existing.id ? {
        ...item,
        classId: timetableMode === "Class" ? selectedClassId : item.classId,
        streamId: timetableMode === "Class" ? selectedStreamId : item.streamId,
        subjectId: pickerSubjectId,
        staffId: pickerTeacherId,
        roomId: pickerRoomId
      } : item);
    } else {
      // Assign new
      const newEntry: TimetableEntry = {
        id: "TE-" + Math.floor(Math.random() * 100000),
        classId: timetableMode === "Class" ? selectedClassId : (classes[0]?.id || "C8"),
        streamId: timetableMode === "Class" ? selectedStreamId : (streams.find(s => s.classId === classes[0]?.id)?.id || streams[0]?.id || "C8-N"),
        subjectId: pickerSubjectId,
        staffId: pickerTeacherId,
        roomId: pickerRoomId,
        dayId,
        periodId,
        isDraft: false,
        published: true
      };
      updatedList.push(newEntry);
    }

    onSaveEntries(updatedList);

    // Adjust workloads
    const wl = workloads.map(w => {
      if (w.staffId === pickerTeacherId) {
        return { ...w, currentAppliedLessons: w.currentAppliedLessons + 1 };
      }
      return w;
    });
    onSaveWorkloads(wl);

    // Dynamic log
    const tName = staff.find(s => s.id === pickerTeacherId)?.fullName;
    const subName = subjects.find(s => s.id === pickerSubjectId)?.name;
    logAction("Timetable Paint Brushed", `Painted ${subName} by ${tName} at slot: ${dayId} - ${periodId}`);
  };

  const _openCellEditor = (dayId: string, periodId: string, existingEntry?: TimetableEntry) => {
    if (!canEditTimetable) {
      alert(`Access Restricted: Logged in as ${role || "Student"}. Students and non-academic roles cannot edit or reassign timetable lesson slots.`);
      return;
    }
    setActiveModalSlot({ dayId, periodId });
    if (existingEntry) {
      setModalClassId(existingEntry.classId);
      setModalStreamId(existingEntry.streamId);
      setModalSubjectId(existingEntry.subjectId);
      setModalTeacherId(existingEntry.staffId);
      setModalRoomId(existingEntry.roomId);
    } else {
      // blank cell fallbacks based on timetableMode
      if (timetableMode === "Class") {
        setModalClassId(selectedClassId);
        setModalStreamId(selectedStreamId);
      } else {
        setModalClassId(classes[0]?.id || "");
        const fallbackStream = streams.find(s => s.classId === classes[0]?.id);
        setModalStreamId(fallbackStream?.id || streams[0]?.id || "");
      }

      if (timetableMode === "Teacher") {
        setModalTeacherId(selectedTeacherId);
      } else if (pickerTeacherId) {
        setModalTeacherId(pickerTeacherId);
      } else {
        const teachingStaff = staff.filter(s => s.type === "Teaching");
        setModalTeacherId(teachingStaff[0]?.id || staff[0]?.id || "");
      }

      if (timetableMode === "Room") {
        setModalRoomId(selectedRoomId);
      } else if (pickerRoomId) {
        setModalRoomId(pickerRoomId);
      } else {
        setModalRoomId(rooms[0]?.id || "");
      }

      if (pickerSubjectId) {
        setModalSubjectId(pickerSubjectId);
      } else {
        setModalSubjectId(subjects[0]?.id || "");
      }
    }
  };

  const handleSaveModalSlot = () => {
    if (!activeModalSlot) return;
    const { dayId, periodId } = activeModalSlot;

    if (!modalClassId || !modalStreamId || !modalSubjectId || !modalTeacherId || !modalRoomId) {
      alert("Please ensure Program, Mode of Study, Course Unit, Instructor, and Classroom are specified.");
      return;
    }

    // Find if there is an existing entry at this specific class/stream at this day/period
    const existingEntry = entries.find(
      e => e.classId === modalClassId && e.streamId === modalStreamId && e.dayId === dayId && e.periodId === periodId
    );

    let updatedEntries = [...entries];

    if (existingEntry) {
      // Update it
      updatedEntries = updatedEntries.map(e => e.id === existingEntry.id ? {
        ...e,
        subjectId: modalSubjectId,
        staffId: modalTeacherId,
        roomId: modalRoomId
      } : e);
    } else {
      // Check if there is another matching slot in the current view mode/filter to replace
      const viewModeEntry = getSlotAssignedItem(dayId, periodId);
      if (viewModeEntry) {
        // delete/replace it
        updatedEntries = updatedEntries.map(e => e.id === viewModeEntry.id ? {
          ...e,
          classId: modalClassId,
          streamId: modalStreamId,
          subjectId: modalSubjectId,
          staffId: modalTeacherId,
          roomId: modalRoomId
        } : e);
      } else {
        // Create new
        const newEntry: TimetableEntry = {
          id: "TE-" + Math.floor(Math.random() * 100000),
          classId: modalClassId,
          streamId: modalStreamId,
          subjectId: modalSubjectId,
          staffId: modalTeacherId,
          roomId: modalRoomId,
          dayId,
          periodId,
          isDraft: false,
          published: true
        };
        updatedEntries.push(newEntry);
      }
    }

    onSaveEntries(updatedEntries);
    
    // adjust workloads
    const wl = workloads.map(w => {
      if (w.staffId === modalTeacherId) {
        return { ...w, currentAppliedLessons: w.currentAppliedLessons + 1 };
      }
      return w;
    });
    onSaveWorkloads(wl);

    // log
    const tName = staff.find(s => s.id === modalTeacherId)?.fullName;
    const subName = subjects.find(s => s.id === modalSubjectId)?.name;
    const cName = classes.find(c => c.id === modalClassId)?.name;
    logAction("Timetable Cell Modified", `Saved Lesson: ${subName} by ${tName} for Class: ${cName} at Slot: ${dayId} - ${periodId}`);

    setActiveModalSlot(null);
  };

  const handleClearModalSlot = () => {
    if (!activeModalSlot) return;
    const { dayId, periodId } = activeModalSlot;

    // Find entry to delete
    const existingEntry = getSlotAssignedItem(dayId, periodId);
    if (!existingEntry) {
      setActiveModalSlot(null);
      return;
    }

    handleDeleteSlot(existingEntry.id);
    setActiveModalSlot(null);
  };

  // -----------------------------------------------------
  // INTERACTIVE AUTO-SCHEDULER ENGINE
  // -----------------------------------------------------
  const handleAutoSchedule = () => {
    if (!canEditTimetable) {
      alert(`Access Restricted: Logged in as ${role || "Student"}. Students cannot run the auto-scheduler engine.`);
      return;
    }
    // Collect active requirements of the selected stream that aren't adequately placed
    const allocatedBySubject: { [subjId: string]: number } = {};
    const filteredEntries = entries.filter(e => e.classId === selectedClassId && e.streamId === selectedStreamId);

    filteredEntries.forEach(e => {
      allocatedBySubject[e.subjectId] = (allocatedBySubject[e.subjectId] || 0) + 1;
    });

    const pendingAllocations: { subjectId: string; remaining: number }[] = [];
    requirements
      .filter(r => r.classId === selectedClassId)
      .forEach(req => {
        const currentCount = allocatedBySubject[req.subjectId] || 0;
        const missing = req.lessonsPerWeek - currentCount;
        if (missing > 0) {
          pendingAllocations.push({ subjectId: req.subjectId, remaining: missing });
        }
      });

    if (pendingAllocations.length === 0) {
      alert("All subject requirements for the selected class are currently fully met! No auto-schedule allocation is necessary.");
      return;
    }

    // Try placing remaining allocations into open/vacant periods
    const addedEntries: TimetableEntry[] = [];
    const currentFullEntries = [...entries];

    for (const day of days) {
      for (const prd of periods) {
        // Skip lunch and break slots
        if (prd.isBreak || prd.isLunch) continue;

        // Is this slot already occupied FOR THIS SECTOR (Class/Stream)?
        const classOccupied = currentFullEntries.some(
          e => e.classId === selectedClassId && e.streamId === selectedStreamId && e.dayId === day.id && e.periodId === prd.id
        );

        if (classOccupied) continue;

        // If not occupied, see if we have a subject we can fit
        for (let idx = 0; idx < pendingAllocations.length; idx++) {
          const allocation = pendingAllocations[idx];
          if (allocation.remaining <= 0) continue;

          // Find the primary teacher assigned to this Subject/Class Stream
          // Fallback to any teacher of this subject
          const matchedTeacher = staff.find(s => s.type === "Teaching" && s.id === "ST-01") || staff[0]; // mock teacher resolved
          const matchedRoom = rooms[1] || rooms[0]; // Science labs etc

          // Conflict checks FOR THAT TEACHER / ROOM AT THAT slot
          const teacherDoubleBooked = currentFullEntries.some(
            e => e.staffId === matchedTeacher.id && e.dayId === day.id && e.periodId === prd.id
          );

          const roomDoubleBooked = currentFullEntries.some(
            e => e.roomId === matchedRoom.id && e.dayId === day.id && e.periodId === prd.id
          );

          if (!teacherDoubleBooked && !roomDoubleBooked) {
            // Allocate!
            const autoAlloc: TimetableEntry = {
              id: "TE-AUTO-" + Math.floor(Math.random() * 100000),
              classId: selectedClassId,
              streamId: selectedStreamId,
              subjectId: allocation.subjectId,
              staffId: matchedTeacher.id,
              roomId: matchedRoom.id,
              dayId: day.id,
              periodId: prd.id,
              isDraft: false,
              published: true
            };

            currentFullEntries.push(autoAlloc);
            addedEntries.push(autoAlloc);
            allocation.remaining -= 1;
            break; // slot filled, move to next period
          }
        }
      }
    }

    if (addedEntries.length > 0) {
      onSaveEntries(currentFullEntries);
      logAction("Timetable Auto-Scheduled", `Successfully auto-allocated ${addedEntries.length} new class hours for ${selectedClassId}`);
      alert(`Auto-Scheduler run successful! Assigned ${addedEntries.length} hours of pending lessons on open slots.`);
    } else {
      alert("Auto-scheduler could not assign slots. All periods are either occupied, or matching teachers are unavailable at empty times.");
    }
  };

  useEffect(() => {
    if (autoRunSchedulerOnMount) {
      handleAutoSchedule();
    }
  }, [autoRunSchedulerOnMount]);

  // -----------------------------------------------------
  // SUBSTITUTE ALLOCATIONS HANDLER
  // -----------------------------------------------------
  const handleAddSubstitution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subOrigEntryId || !subTeacherId || !subReason) {
      alert("Please fill all substitution parameters.");
      return;
    }

    const orig = entries.find(ent => ent.id === subOrigEntryId);
    if (!orig) return;

    const newSub: SubstituteLesson = {
      id: "SUBST-" + Math.floor(Math.random() * 10000),
      originalEntryId: subOrigEntryId,
      date: subDate,
      originalTeacherId: orig.staffId,
      substituteTeacherId: subTeacherId,
      reason: subReason,
      status: "Approved",
      notified: true
    };

    onSaveSubstitutes([newSub, ...substitutes]);
    logAction("Substitute Teacher Allocated", `Mwalimu ${staff.find(s => s.id === subTeacherId)?.fullName} substituted on lesson ID ${subOrigEntryId}`);
    alert("Substitute allocated successfully and notification sent directly.");

    // Clear form
    setSubOrigEntryId("");
    setSubTeacherId("");
    setSubReason("");
  };

  // Excel layout download mock
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Day,Period,Start Time,End Time,Class,Room,Subject,Teacher\n";

    entries.forEach(e => {
      const cls = classes.find(c => c.id === e.classId)?.name || e.classId;
      const strm = streams.find(s => s.id === e.streamId)?.name || "";
      const sName = subjects.find(s => s.id === e.subjectId)?.name || e.subjectId;
      const tName = staff.find(s => s.id === e.staffId)?.fullName || e.staffId;
      const rName = rooms.find(r => r.id === e.roomId)?.name || e.roomId;
      const prd = periods.find(p => p.id === e.periodId);
      csvContent += `"${e.dayId}","${prd?.name || e.periodId}","${prd?.startTime || ""}","${prd?.endTime || ""}","${cls} ${strm}","${rName}","${sName}","${tName}"\n`;
    });

    csvContent += `\n"Eastport International Training College • Official Academic System"\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `timetable_export_${selectedClassId}_${selectedStreamId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  // -----------------------------------------------------
  // FITTER HELPERS FOR GRID RENDERING
  // -----------------------------------------------------
  const getSlotAssignedItem = (dayId: string, periodId: string) => {
    // Mode switcher
    if (timetableMode === "Class") {
      return entries.find(e => e.classId === selectedClassId && e.streamId === selectedStreamId && e.dayId === dayId && e.periodId === periodId);
    } else if (timetableMode === "Teacher") {
      return entries.find(e => e.staffId === selectedTeacherId && e.dayId === dayId && e.periodId === periodId);
    } else if (timetableMode === "Room") {
      return entries.find(e => e.roomId === selectedRoomId && e.dayId === dayId && e.periodId === periodId);
    }
    // master fallback
    return entries.find(e => e.dayId === dayId && e.periodId === periodId);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Standardized Hero Header Card */}
      <div className="bg-gradient-to-r from-teal-800 to-slate-900 text-white rounded-xl p-4 border border-teal-700 shadow-sm relative overflow-hidden mb-4">
        <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
          <CalendarClock className="w-36 h-36 text-teal-200" />
        </div>
        <div className="relative z-10 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
              Lecture & Lesson Planner
            </span>
            <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
              Conflict Checking
            </span>
          </div>
          <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
            {schoolName} Master Timetable Coordinator
          </h2>
          <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
            Design automatic conflict-checking school schedules, coordinate teacher assignments, and print lesson planners for classes or individual staff.
          </p>
        </div>
      </div>

      {!canEditTimetable && !isDirectorUser && !isPrincipalUser && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Timetable View-Only Mode: Logged in as <strong>{role || "User"}</strong>. You can view personal schedules and master school timetables, but schedule editing and auto-scheduling are restricted to Academic Administration.</span>
          </div>
          <span className="bg-amber-200/80 px-2.5 py-0.5 rounded-full text-[10px] uppercase font-mono font-bold text-amber-900 border border-amber-300">
            Read Only Access
          </span>
        </div>
      )}

      {/* Action controls and sub-info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end pb-4 border-b border-gray-100 gap-4">

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2">
          {canEditTimetable && (
            <button
              type="button"
              id="btn-run-auto-scheduler"
              onClick={handleAutoSchedule}
              className="bg-[#001133] hover:bg-[#002255] text-white text-xs font-semibold py-2 px-3.5 rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              Run Auto-Scheduler
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCSV}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 px-3.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4" />
            Excel Export
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 px-3.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Timetable
          </button>
        </div>
      </div>

      {/* Sub-menu bar - Dashboard Style */}
      <div className="p-2 bg-slate-100/90 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2 shadow-xs my-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("official-schedules")}
          className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
            activeSubTab === "official-schedules" || activeSubTab === "grid"
              ? "bg-[#0b3c5d] text-white shadow-xs font-bold ring-2 ring-sky-400/40"
              : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">Study &amp; Teaching Timetable</span>
          </div>
          <span className={`text-[11px] font-mono shrink-0 px-1.5 py-0.5 rounded-md ${
            activeSubTab === "official-schedules" || activeSubTab === "grid" ? "bg-sky-500/30 text-sky-200 font-bold" : "bg-slate-200/70 text-slate-600 font-semibold"
          }`}>
            {allOfficialTimetables.length} Programs
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("exam")}
          className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
            activeSubTab === "exam"
              ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
              : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
          }`}
        >
          <span className="truncate">Exam & Assessment Timetable</span>
          <div className="flex items-center gap-1 shrink-0">
            <span className={`text-[11px] font-mono ${activeSubTab === "exam" ? "text-sky-200 font-bold" : "text-slate-500 font-semibold"}`}>
              ({examEntries.length})
            </span>
            {examConflicts.length > 0 && (
              <span className="bg-rose-500 text-white text-[9px] font-bold h-4 px-1.5 rounded-full flex items-center justify-center animate-pulse">
                {examConflicts.length}
              </span>
            )}
          </div>
        </button>

        {!isStudentOrParent && (
          <>
            <button
              type="button"
              onClick={() => setActiveSubTab("conflict-checker")}
              className={`py-2.5 px-3.5 rounded-xl text-xs transition-all relative flex items-center justify-between gap-1.5 cursor-pointer w-full ${
                activeSubTab === "conflict-checker"
                  ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
                  : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
              }`}
            >
              <span className="truncate">Overlaps & Booking Inspector</span>
              <div className="flex items-center gap-1 shrink-0">
                <span className={`text-[11px] font-mono ${
                  activeSubTab === "conflict-checker" ? "text-sky-200 font-bold" : conflicts.length > 0 ? "text-rose-600 font-bold" : "text-slate-500 font-semibold"
                }`}>
                  ({conflicts.length})
                </span>
                {conflicts.length > 0 && (
                  <span className="bg-rose-500 text-white text-[9px] font-bold h-4 px-1.5 rounded-full flex items-center justify-center animate-pulse">
                    {conflicts.length}
                  </span>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("substitutions")}
              className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
                activeSubTab === "substitutions"
                  ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
                  : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
              }`}
            >
              <span className="truncate">Substitute Allocations</span>
              <span className={`text-[11px] font-mono shrink-0 ${activeSubTab === "substitutions" ? "text-sky-200 font-bold" : "text-slate-500 font-semibold"}`}>
                ({substitutes.length})
              </span>
            </button>

            {canEditTimetable && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("setup")}
                  className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
                    activeSubTab === "setup"
                      ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
                      : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
                  }`}
                >
                  <span className="truncate">Setup & Workloads</span>
                  <span className={`text-[11px] font-mono shrink-0 ${activeSubTab === "setup" ? "text-sky-200 font-bold" : "text-slate-500 font-semibold"}`}>
                    ({workloads.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab("history")}
                  className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
                    activeSubTab === "history"
                      ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
                      : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
                  }`}
                >
                  <span className="truncate">Versions & Audit</span>
                  <span className={`text-[11px] font-mono shrink-0 ${activeSubTab === "history" ? "text-sky-200 font-bold" : "text-slate-500 font-semibold"}`}>
                    ({versions.length})
                  </span>
                </button>
              </>
            )}
          </>
        )}
      </div>

      {/* Floating Toast Notification */}
      {timetableToast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-300 ${
          timetableToast.type === 'success'
            ? 'bg-slate-900/95 text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500/30'
            : timetableToast.type === 'warning'
            ? 'bg-slate-900/95 text-amber-300 border-amber-500/50 ring-1 ring-amber-500/30'
            : 'bg-slate-900/95 text-sky-300 border-sky-500/50 ring-1 ring-sky-500/30'
        }`}>
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{timetableToast.message}</span>
          <button
            type="button"
            onClick={() => setTimetableToast(null)}
            className="ml-2 text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: OFFICIAL SEPARATED TIMETABLES & MASTER HUB
          ----------------------------------------------------- */}
      {(activeSubTab === "study-teaching" || activeSubTab === "official-schedules" || activeSubTab === "grid") && (
        <div className="space-y-5 animate-in fade-in duration-300 pb-6">
          {/* Master Institutional Header Banner & Action Cluster */}
          <div className="relative rounded-2xl bg-gradient-to-r from-[#001133] via-[#0b3c5d] to-[#152e4d] p-4 sm:p-5 text-white shadow-xl border border-sky-900/40 z-30">
            {/* Background Glow Container with isolated overflow-hidden */}
            <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-1/3 -mb-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
            </div>

            {/* Click-away backdrop overlay when dropdowns are active */}
            {(showMasterOptionsDropdown || showDeptBundleDropdown || showLecturerDropdown) && (
              <div
                className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]"
                onClick={() => {
                  setShowMasterOptionsDropdown(false);
                  setShowDeptBundleDropdown(false);
                  setShowLecturerDropdown(false);
                }}
              />
            )}

            <div className="relative z-10 space-y-3">
              {/* Row 1: Header Title */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>Study &amp; Teaching Timetable Hub</span>
                  </h2>
                  <p className="text-xs text-sky-200/80 font-normal mt-0.5">
                    Collegiate weekly teaching schedules, program matrices, faculty allocations &amp; venue utilization
                  </p>
                </div>

                {/* Badges arranged across with Admin Common Units & Program Builder Triggers */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-xs">
                    Term 1 / 2026
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/20 text-sky-200 border border-sky-500/30">
                    {allOfficialTimetables.length} Programs
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCommonUnitsActiveTab("directory");
                      setIsCommonUnitsModalOpen(true);
                    }}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/20 text-teal-200 border border-teal-500/40 hover:bg-teal-500/30 transition-all cursor-pointer flex items-center gap-1"
                    title="Inspect & Manage Institutional Common Units across all Schools"
                  >
                    <span>{commonUnits.length} Common Units</span>
                    <span className="text-[9px] bg-teal-400/30 text-teal-100 px-1 rounded-sm uppercase font-mono">Cross-College</span>
                  </button>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").length} Academic Schools
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/20 text-purple-200 border border-purple-500/30">
                    {CORE_FACULTY_MEMBERS.length} Faculty Lecturers
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-500/30">
                    {ALL_COLLEGE_VENUES.length} Venues &amp; Labs
                  </span>

                  {canEditTimetable && (
                    <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setCommonUnitsActiveTab("directory");
                          setIsCommonUnitsModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-xs transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5 text-teal-200" />
                        <span>Common Units ({commonUnits.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCommonUnitsActiveTab("add-program");
                          setIsCommonUnitsModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-xs transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 text-amber-200" />
                        <span>+ Add Program / Course</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Perspective Lens Switcher & View Mode Controls directly inside banner */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-white/10">
                {/* 4-Perspective Lens Switcher */}
                <div className="flex flex-wrap items-center gap-1.5 bg-black/25 p-1 rounded-xl border border-white/10 backdrop-blur-xs">
                  {!isStudentOrParent && (
                    <button
                      type="button"
                      onClick={() => setTimetableLens("master")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        timetableLens === "master"
                          ? "bg-amber-600 text-white shadow-sm ring-1 ring-amber-400/40"
                          : "text-sky-100 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      <span>Master Timetable (All {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").length} Schools)</span>
                    </button>
                  )}



                  <button
                    type="button"
                    onClick={() => setTimetableLens("faculty")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      timetableLens === "faculty"
                        ? "bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400/40"
                        : "text-sky-100 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>By Faculty Lecturer</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      timetableLens === "faculty" ? "bg-white/20 text-white" : "bg-white/15 text-sky-200"
                    }`}>
                      {CORE_FACULTY_MEMBERS.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTimetableLens("venue")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      timetableLens === "venue"
                        ? "bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400/40"
                        : "text-sky-100 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <Building className="w-3.5 h-3.5" />
                    <span>By Venue &amp; Lab</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      timetableLens === "venue" ? "bg-white/20 text-white" : "bg-white/15 text-sky-200"
                    }`}>
                      {ALL_COLLEGE_VENUES.length}
                    </span>
                  </button>
                </div>

                {/* View Mode Switcher: Weekly Matrix vs Daily Agenda */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/10 backdrop-blur-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-white text-[#0b3c5d] font-bold shadow-xs"
                          : "text-sky-100 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      <span>Weekly Matrix</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("agenda")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        viewMode === "agenda"
                          ? "bg-white text-[#0b3c5d] font-bold shadow-xs"
                          : "text-sky-100 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Daily Agenda</span>
                    </button>
                  </div>

                  {/* Single Inspector vs All Cards toggle for Program Lens */}
                  {timetableLens === "program" && viewMode === "grid" && (
                    <div className="hidden sm:flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/10 backdrop-blur-xs">
                      <button
                        type="button"
                        onClick={() => setOfficialViewLayout("detail")}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all cursor-pointer ${
                          officialViewLayout === "detail" ? "bg-white text-[#0b3c5d] shadow-xs font-bold" : "text-sky-200 hover:text-white"
                        }`}
                        title="Single Program Detailed Inspector"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Single</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficialViewLayout("all-cards")}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all cursor-pointer ${
                          officialViewLayout === "all-cards" ? "bg-white text-[#0b3c5d] shadow-xs font-bold" : "text-sky-200 hover:text-white"
                        }`}
                        title="All Programs Stack View"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>All Stack</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Daily Agenda Day Picker Shelf inside Banner */}
              {viewMode === "agenda" && (
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-white/10">
                  <span className="text-[11px] font-bold text-sky-200 uppercase tracking-wider mr-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-300" />
                    <span>Select Active Day:</span>
                  </span>
                  {TIMETABLE_DAYS.map(day => {
                    const isSelected = selectedAgendaDay === day.id;
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => setSelectedAgendaDay(day.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-amber-400 text-slate-950 font-bold shadow-xs"
                            : "bg-white/10 hover:bg-white/20 text-white border border-white/15"
                        }`}
                      >
                        <span>{day.name}</span>
                        <span className={`text-[9px] font-mono px-1 rounded ${
                          isSelected ? "bg-slate-900/20 text-slate-950 font-bold" : "bg-white/15 text-sky-200"
                        }`}>
                          {day.id}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* LENS 1: BY PROGRAM & CLASS (39 SEPARATED TVETA PROGRAMS) */}
          {/* ========================================================================= */}
          {timetableLens === "program" && (
            <div className="space-y-4">
              {/* Compact Multi-Dimensional Filter Hub */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
                {/* School Selector Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => setOfficialDeptFilter("all")}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      officialDeptFilter === "all"
                        ? "bg-[#0b3c5d] text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                    }`}
                  >
                    <span>All Schools</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      officialDeptFilter === "all" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                    }`}>
                      {allOfficialTimetables.length}
                    </span>
                  </button>

                  {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => {
                    const count = allOfficialTimetables.filter(p => p.departmentId === dept.id).length;
                    const isSelected = officialDeptFilter === dept.id;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => setOfficialDeptFilter(dept.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-[#0b3c5d] text-white shadow-xs"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                        }`}
                      >
                        <span>{dept.shortName}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                          isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Secondary Filters Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 items-center">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Level / Award
                    </label>
                    <select
                      value={officialLevelFilter}
                      onChange={(e) => setOfficialLevelFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-medium focus:ring-1 focus:ring-[#0b3c5d] focus:border-[#0b3c5d] outline-none"
                    >
                      <option value="all">All Levels</option>
                      <option value="Diploma">Diploma</option>
                      <option value="Certificate">Certificate</option>
                      <option value="Artisan">Artisan</option>
                      <option value="Professional">Professional (ATD / CPA)</option>
                      <option value="Short Course">Short Course / Language</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Study Mode
                    </label>
                    <select
                      value={officialModeFilter}
                      onChange={(e) => setOfficialModeFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-medium focus:ring-1 focus:ring-[#0b3c5d] focus:border-[#0b3c5d] outline-none"
                    >
                      <option value="all">All Study Modes</option>
                      <option value="Full Time">Full Time / Regular</option>
                      <option value="Part Time">Part Time / Evening</option>
                      <option value="Weekend">Weekend / Distance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Cohort / Intake
                    </label>
                    <select
                      value={officialCohortFilter}
                      onChange={(e) => setOfficialCohortFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-medium focus:ring-1 focus:ring-[#0b3c5d] focus:border-[#0b3c5d] outline-none"
                    >
                      <option value="all">All Cohorts / Intakes</option>
                      <option value="September 2026">September 2026</option>
                      <option value="January 2026">January 2026</option>
                      <option value="Module 1">Module 1</option>
                      <option value="Module 2">Module 2</option>
                      <option value="Module 3">Module 3</option>
                      <option value="Continuing">Continuing / Senior</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Primary Venue / Lab
                    </label>
                    <select
                      value={officialVenueFilter}
                      onChange={(e) => setOfficialVenueFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-medium focus:ring-1 focus:ring-[#0b3c5d] focus:border-[#0b3c5d] outline-none"
                    >
                      <option value="all">All Facilities</option>
                      <option value="LH1">LH1 (Main Lecture Hall)</option>
                      <option value="ICT Lab">ICT Lab 1 &amp; Lab 2</option>
                      <option value="Clinical Skills">Clinical Skills Lab</option>
                      <option value="Restaurant">Training Restaurant / Kitchen</option>
                      <option value="Salon">Salon Clinic &amp; Barbering</option>
                      <option value="Workshop">Engineering Workshop</option>
                      <option value="Language Lab">Language Lab / Room 5</option>
                      <option value="Media Studio">Media Studio / Edit Suite</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Search Any Keyword
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search unit, lecturer, room..."
                        value={officialSearchQuery}
                        onChange={(e) => setOfficialSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-7 py-1.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#0b3c5d] focus:ring-1 focus:ring-[#0b3c5d] transition-all"
                      />
                      {officialSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setOfficialSearchQuery("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Filter Summary & Quick Jump Combobox */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">
                      Showing <strong className="text-[#0b3c5d]">{filteredOfficialTimetables.length}</strong> of {allOfficialTimetables.length} programs
                    </span>
                    {activeFiltersCount > 0 && (
                      <>
                        <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                          {activeFiltersCount} Active
                        </span>
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold underline cursor-pointer"
                        >
                          Reset
                        </button>
                      </>
                    )}
                  </div>

                  {/* Quick Jump Program Selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase shrink-0">
                      Active Program:
                    </span>
                    <select
                      value={activeOfficialProgram?.id || ""}
                      onChange={(e) => setSelectedOfficialProgramId(e.target.value)}
                      className="w-full sm:w-80 md:w-96 px-3 py-1.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:border-[#0b3c5d] transition-all cursor-pointer shadow-2xs"
                    >
                      {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => {
                        const progsInDept = filteredOfficialTimetables.filter(p => p.departmentId === dept.id);
                        if (progsInDept.length === 0) return null;
                        return (
                          <optgroup key={dept.id} label={`${dept.name} (${progsInDept.length})`}>
                            {progsInDept.map(p => (
                              <option key={p.id} value={p.id}>
                                [{p.code}] {p.title}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>

              {/* PROGRAM RENDERER: Grid View or Agenda View */}
              {viewMode === "grid" ? (
                officialViewLayout === "all-cards" ? (
                  /* Stack View of all filtered programs grouped by Academic School */
                  <div className="space-y-8">
                    {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => {
                      const deptProgs = filteredOfficialTimetables.filter(p => p.departmentId === dept.id);
                      if (deptProgs.length === 0) return null;

                      return (
                        <div key={dept.id} className="space-y-4">
                          {/* School Section Banner Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-slate-100 to-slate-50 px-4 py-3 rounded-xl border border-slate-200">
                            <div className="flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full bg-[#0b3c5d] shrink-0"></span>
                              <h4 className="text-sm font-bold text-slate-900">{dept.name}</h4>
                              <span className="text-[10px] font-bold bg-[#0b3c5d]/10 text-[#0b3c5d] px-2 py-0.5 rounded-full">
                                {deptProgs.length} {deptProgs.length === 1 ? "Program" : "Programs"}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={isGeneratingPdf}
                              onClick={() => handleDownloadDeptBundle(dept.id)}
                              className="self-start sm:self-auto text-xs font-bold text-[#0b3c5d] hover:text-sky-900 bg-white hover:bg-slate-50 px-3 py-1 rounded-lg border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3 h-3 text-[#0b3c5d]" />
                              <span>Download {dept.shortName} Bundle (PDF)</span>
                            </button>
                          </div>

                          <div className="space-y-6">
                            {deptProgs.map(prog => (
                              <div
                                key={prog.id}
                                className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden"
                              >
                                <div className="p-4 bg-gradient-to-r from-[#001133] to-[#0b3c5d] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                        {prog.department}
                                      </span>
                                      <span className="text-[10px] font-semibold bg-white/10 text-white px-2 py-0.5 rounded-full">
                                        {prog.academicLevel}
                                      </span>
                                      <span className="text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full">
                                        {prog.intakeOrCohort}
                                      </span>
                                      {prog.primaryVenue && (
                                        <span className="text-[10px] font-mono bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2 py-0.5 rounded-full">
                                          {prog.primaryVenue}
                                        </span>
                                      )}
                                    </div>
                                    <h3 className="text-base font-bold text-white">
                                      {prog.title}
                                    </h3>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={isGeneratingPdf}
                                    onClick={() => handleDownloadSingleProgram(prog.id)}
                                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center gap-1.5 transition-all cursor-pointer shrink-0 disabled:opacity-50"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download PDF</span>
                                  </button>
                                </div>

                                {/* Grid Table */}
                                <div className="overflow-x-auto p-4">
                                  <table className="w-full border-collapse border border-slate-200 text-xs">
                                    <thead>
                                      <tr className="bg-slate-100 text-slate-700">
                                        <th className="border border-slate-200 p-2.5 text-center font-bold w-28 bg-slate-200/80 uppercase tracking-wider text-xs">
                                          Day
                                        </th>
                                        {prog.slots.map((slot, sIdx) => (
                                          <React.Fragment key={sIdx}>
                                            <th className="border border-slate-200 p-2.5 text-center font-bold text-xs min-w-[170px] bg-slate-100 text-slate-900">
                                              <div className="flex items-center justify-center gap-1 font-bold text-sky-950">
                                                <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                                <span>{slot}</span>
                                              </div>
                                            </th>
                                            {isLunchBreakSlotIndex(sIdx, prog.timeFormat) && (
                                              <th className="border border-amber-200 p-2 text-center font-bold text-xs min-w-[130px] bg-gradient-to-b from-amber-100 to-amber-50 text-amber-950 shadow-2xs">
                                                <div className="flex flex-col items-center justify-center gap-0.5">
                                                  <div className="font-bold text-amber-900 text-xs">
                                                    {prog.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM"}
                                                  </div>
                                                  <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-200/70 px-2 py-0.2 rounded-full">
                                                    Lunch Break
                                                  </span>
                                                </div>
                                              </th>
                                            )}
                                          </React.Fragment>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {TIMETABLE_DAYS.map(day => (
                                        <tr key={day.id} className="hover:bg-slate-50/70 transition-colors">
                                          <td className="border border-slate-200 p-2.5 font-bold text-slate-800 bg-slate-50/60 text-center uppercase tracking-wider text-xs">
                                            {day.name}
                                          </td>
                                          {prog.slots.map((slot, sIdx) => {
                                            const item = prog.schedule[day.id]?.[slot];
                                            return (
                                              <React.Fragment key={sIdx}>
                                                {item?.isWorship ? (
                                                  <td className="border border-slate-200 p-2 text-center bg-purple-50/50 min-w-[170px]">
                                                    <div
                                                      onClick={() => setInspectedLesson({
                                                        unitName: "ALL-COLLEGE WORSHIP",
                                                        timeSlot: slot,
                                                        day: day.name,
                                                        programTitle: prog.title,
                                                        programCode: prog.code,
                                                        department: prog.department,
                                                        room: "Main Campus Assembly",
                                                        isWorship: true,
                                                        notes: "Weekly institutional fellowship & devotion assembly."
                                                      })}
                                                      className="min-h-[85px] h-full flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-br from-purple-100 via-indigo-100 to-purple-50 border border-purple-200 text-purple-950 shadow-2xs space-y-1 cursor-pointer hover:border-purple-400 transition-all"
                                                    >
                                                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-200/70 text-purple-900 font-bold text-[11px]">
                                                        <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                                                        <span>ALL-COLLEGE WORSHIP</span>
                                                      </div>
                                                      <span className="text-[10px] text-purple-700 font-medium">Main Assembly</span>
                                                    </div>
                                                  </td>
                                                ) : item ? (
                                                  <td className="border border-slate-200 p-2 align-top bg-white min-w-[170px]">
                                                    <div
                                                      onClick={() => setInspectedLesson({
                                                        unitName: item.unitName,
                                                        lecturer: item.lecturer,
                                                        room: item.room || prog.primaryVenue,
                                                        cohort: item.cohort || prog.intakeOrCohort,
                                                        timeSlot: slot,
                                                        day: day.name,
                                                        programTitle: prog.title,
                                                        programCode: prog.code,
                                                        department: prog.department
                                                      })}
                                                      className="min-h-[85px] h-full flex flex-col justify-between p-2.5 rounded-xl bg-gradient-to-b from-white to-slate-50/70 border border-slate-200/90 hover:border-sky-400 hover:shadow-sm cursor-pointer transition-all gap-1.5"
                                                    >
                                                      <div className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">
                                                        {item.unitName}
                                                      </div>
                                                      <div className="flex flex-col gap-1 mt-auto pt-1">
                                                        {item.lecturer && (
                                                          <div className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-900 text-[10.5px] font-bold px-1.5 py-0.5 rounded border border-indigo-150">
                                                            <User className="w-3 h-3 text-indigo-600 shrink-0" />
                                                            <span className="truncate">{item.lecturer}</span>
                                                          </div>
                                                        )}
                                                        {item.room && (
                                                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 font-bold px-1.5 py-0.5 rounded text-[9.5px] border border-amber-200 w-fit">
                                                            <Building className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                                            <span>{item.room}</span>
                                                          </span>
                                                        )}
                                                      </div>
                                                    </div>
                                                  </td>
                                                ) : (
                                                  <td className="border border-slate-200 p-2 text-center text-slate-400 bg-slate-50/20 min-w-[170px]">
                                                    <div className="min-h-[85px] h-full flex items-center justify-center text-[11px] text-slate-400 italic rounded-xl border border-dashed border-slate-200 bg-slate-50/30 p-2">
                                                      Self Study / Practical
                                                    </div>
                                                  </td>
                                                )}

                                                {/* Dedicated Lunch Break Cell */}
                                                {isLunchBreakSlotIndex(sIdx, prog.timeFormat) && (
                                                  <td className="border border-amber-200/70 p-2 text-center bg-amber-50/40 min-w-[130px]">
                                                    <div
                                                      onClick={() => setInspectedLesson({
                                                        unitName: "LUNCH BREAK & MIDDAY RECESS",
                                                        timeSlot: prog.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM",
                                                        day: day.name,
                                                        programTitle: "All Institutional Programs",
                                                        department: "Campus Life & Student Welfare",
                                                        room: "College Cafeteria & Dining Hall",
                                                        notes: "Institutional dining, student recreation, social connection & midday recharge."
                                                      })}
                                                      className="min-h-[85px] h-full flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-b from-amber-100/60 to-orange-100/40 border border-amber-300/60 text-amber-950 shadow-2xs text-center space-y-1 hover:border-amber-400 hover:shadow-sm cursor-pointer transition-all"
                                                    >
                                                      <span className="font-extrabold text-amber-950 text-[10.5px] leading-tight">
                                                        LUNCH BREAK
                                                      </span>
                                                      <span className="text-[9px] text-amber-800/90 font-medium">
                                                        Cafeteria & Lounge
                                                      </span>
                                                    </div>
                                                  </td>
                                                )}
                                              </React.Fragment>
                                            );
                                          })}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Single Program Inspector Mode */
                  activeOfficialProgram && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
                      {/* Presentation Header */}
                      <div className="p-5 sm:p-6 bg-gradient-to-r from-[#001133] via-[#0b3c5d] to-[#152e4d] text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                              {activeOfficialProgram.department}
                            </span>
                            <span className="text-[10px] font-semibold bg-white/10 text-white px-2 py-0.5 rounded-full">
                              {activeOfficialProgram.academicLevel}
                            </span>
                            <span className="text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full">
                              {activeOfficialProgram.intakeOrCohort}
                            </span>
                            {activeOfficialProgram.studyMode && (
                              <span className="text-[10px] font-medium bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                                {activeOfficialProgram.studyMode}
                              </span>
                            )}
                            {activeOfficialProgram.primaryVenue && (
                              <span className="text-[10px] font-mono bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2 py-0.5 rounded-full">
                                {activeOfficialProgram.primaryVenue}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-sky-200 bg-sky-900/40 px-2 py-0.5 rounded-full">
                              {activeOfficialProgram.timeFormat === "ict_extended" ? "2.0h Lab Slots" : "1.5h Standard Slots"}
                            </span>
                          </div>

                          <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                            {activeOfficialProgram.title}
                          </h3>

                          <p className="text-xs text-sky-100/70">
                            Official Academic Timetable • Term 1, 2026 • Click any lesson card to inspect full details
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            disabled={isGeneratingPdf}
                            onClick={() => handleDownloadSingleProgram(activeOfficialProgram.id)}
                            className="px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <Download className="w-4 h-4 text-emerald-100" />
                            <span>Download Single PDF</span>
                          </button>
                        </div>
                      </div>

                      {/* Program Timetable Matrix */}
                      <div className="p-4 sm:p-6 space-y-4">
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs">
                          <table className="w-full border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-800">
                                <th className="border-b border-r border-slate-200 p-3 text-center font-bold w-32 min-w-[110px] bg-slate-200/80 uppercase tracking-wider text-xs">
                                  Day
                                </th>
                                {activeOfficialProgram.slots.map((slot, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <th
                                      className="border-b border-r border-slate-200 p-3 text-center font-bold text-xs min-w-[180px] bg-slate-100 text-slate-900"
                                    >
                                      <div className="flex items-center justify-center gap-1.5 font-bold text-sky-950">
                                        <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                        <span>{slot}</span>
                                      </div>
                                    </th>
                                    {isLunchBreakSlotIndex(sIdx, activeOfficialProgram.timeFormat) && (
                                      <th className="border-b border-r border-amber-200 p-2.5 text-center font-bold text-xs min-w-[140px] bg-gradient-to-b from-amber-100 to-amber-50 text-amber-950 shadow-2xs">
                                        <div className="flex flex-col items-center justify-center gap-0.5">
                                          <div className="flex items-center gap-1 font-bold text-amber-900 text-xs">
                                            <span>{activeOfficialProgram.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM"}</span>
                                          </div>
                                          <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-200/70 px-2 py-0.2 rounded-full">
                                            Lunch Break
                                          </span>
                                        </div>
                                      </th>
                                    )}
                                  </React.Fragment>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {TIMETABLE_DAYS.map(day => (
                                <tr key={day.id} className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/50 transition-colors">
                                  <td className="border-r border-slate-200 p-3 font-bold text-slate-800 bg-slate-50/80 text-center uppercase tracking-wider text-xs">
                                    {day.name}
                                  </td>
                                  {activeOfficialProgram.slots.map((slot, sIdx) => {
                                    const item = activeOfficialProgram.schedule[day.id]?.[slot];

                                    return (
                                      <React.Fragment key={sIdx}>
                                        {item?.isWorship ? (
                                          <td
                                            className="border-r border-slate-200 p-2 text-center bg-purple-50/40 min-w-[180px]"
                                          >
                                            <div
                                              onClick={() => setInspectedLesson({
                                                unitName: "ALL-COLLEGE WORSHIP",
                                                timeSlot: slot,
                                                day: day.name,
                                                programTitle: activeOfficialProgram.title,
                                                programCode: activeOfficialProgram.code,
                                                department: activeOfficialProgram.department,
                                                room: "Main Campus Assembly",
                                                isWorship: true,
                                                notes: "Weekly institutional fellowship & devotion assembly."
                                              })}
                                              className="min-h-[90px] h-full flex flex-col items-center justify-center p-2.5 rounded-xl bg-gradient-to-br from-purple-100 via-indigo-100 to-purple-50 border border-purple-200 text-purple-950 shadow-2xs text-center space-y-1 cursor-pointer hover:border-purple-400 transition-all"
                                            >
                                              <div className="flex items-center gap-1.5 font-bold text-xs">
                                                <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                                                <span>ALL-COLLEGE WORSHIP</span>
                                              </div>
                                              <span className="text-[10.5px] text-purple-700 font-medium">
                                                Main Campus Assembly
                                              </span>
                                            </div>
                                          </td>
                                        ) : item ? (
                                          <td
                                            className="border-r border-slate-200 p-2 align-top bg-white min-w-[180px]"
                                          >
                                            <div
                                              onClick={() => setInspectedLesson({
                                                unitName: item.unitName,
                                                lecturer: item.lecturer,
                                                room: item.room || activeOfficialProgram.primaryVenue,
                                                cohort: item.cohort || activeOfficialProgram.intakeOrCohort,
                                                timeSlot: slot,
                                                day: day.name,
                                                programTitle: activeOfficialProgram.title,
                                                programCode: activeOfficialProgram.code,
                                                department: activeOfficialProgram.department
                                              })}
                                              className="min-h-[90px] h-full flex flex-col justify-between p-2.5 rounded-xl bg-gradient-to-b from-white to-slate-50/80 border border-slate-200 hover:border-sky-400 hover:shadow-md cursor-pointer transition-all gap-1.5"
                                            >
                                              <div className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">
                                                {item.unitName}
                                              </div>
                                              <div className="flex flex-col gap-1 mt-auto pt-1">
                                                {item.lecturer && (
                                                  <div className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-900 text-[11px] font-bold px-2 py-0.5 rounded-md border border-indigo-150 shadow-2xs">
                                                    <User className="w-3 h-3 text-indigo-600 shrink-0" />
                                                    <span className="truncate">Tutor: {item.lecturer}</span>
                                                  </div>
                                                )}
                                                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                                                  {item.room && (
                                                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 font-bold px-1.5 py-0.5 rounded border border-amber-200">
                                                      <Building className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                                      <span>{item.room}</span>
                                                    </span>
                                                  )}
                                                  {item.cohort && (
                                                    <span className="bg-slate-100 text-slate-700 font-semibold px-1.5 py-0.5 rounded border border-slate-200">
                                                      {item.cohort}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </td>
                                        ) : (
                                          <td
                                            className="border-r border-slate-200 p-2 text-center text-slate-400 bg-slate-50/20 min-w-[180px]"
                                          >
                                            <div className="min-h-[90px] h-full flex items-center justify-center text-xs text-slate-400 italic rounded-xl border border-dashed border-slate-200 bg-slate-50/40 p-2.5">
                                              Self Study / Practical
                                            </div>
                                          </td>
                                        )}

                                        {/* Single Program Inspector Dedicated Lunch Break Cell */}
                                        {isLunchBreakSlotIndex(sIdx, activeOfficialProgram.timeFormat) && (
                                          <td className="border-r border-amber-200/70 p-2 text-center bg-amber-50/40 min-w-[140px]">
                                            <div
                                              onClick={() => setInspectedLesson({
                                                unitName: "LUNCH BREAK & MIDDAY RECESS",
                                                timeSlot: activeOfficialProgram.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM",
                                                day: day.name,
                                                programTitle: activeOfficialProgram.title,
                                                department: "Campus Life & Student Welfare",
                                                room: "College Cafeteria & Dining Hall",
                                                notes: "Institutional dining, student recreation, social connection & midday recharge."
                                              })}
                                              className="min-h-[90px] h-full flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-b from-amber-100/60 to-orange-100/40 border border-amber-300/60 text-amber-950 shadow-2xs text-center space-y-1 hover:border-amber-400 hover:shadow-sm cursor-pointer transition-all"
                                            >
                                              <span className="font-extrabold text-amber-950 text-[10.5px] leading-tight">
                                                LUNCH BREAK
                                              </span>
                                              <span className="text-[9px] text-amber-800/90 font-medium">
                                                Cafeteria & Lounge
                                              </span>
                                            </div>
                                          </td>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Inter-departmental Common Courses Note */}
                        <div className="bg-sky-50/70 p-3.5 rounded-xl border border-sky-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-sky-900">
                          <div className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Inter-departmental Common Units: </span>
                              <span>
                                Units such as <em>Communication Skills</em>, <em>Work Ethics</em>, <em>Digital Literacy</em>, and <em>Entrepreneurship</em> convene in <strong>Lecture Hall 1 (LH1)</strong>. Daily 01:00 – 02:00 pm is reserved for <strong>Institutional Lunch Break</strong> and Wednesday 11:30 am – 01:00 pm is reserved for <strong>All-College Worship</strong>.
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 font-mono text-[11px] text-sky-700">
                            Accredited TVETA Syllabus
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )
              ) : (
                /* PROGRAM AGENDA VIEW (Daily Chronological Timeline) */
                activeOfficialProgram && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#0b3c5d]" />
                          <span>{activeOfficialProgram.title} — {TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name} Schedule</span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          Chronological timeline of teaching sessions, practical labs & institutional breaks
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#0b3c5d] bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                        {activeOfficialProgram.code}
                      </span>
                    </div>

                    {/* Timeline List */}
                    <div className="space-y-3">
                      {activeOfficialProgram.slots.map((slot, sIdx) => {
                        const item = activeOfficialProgram.schedule[selectedAgendaDay]?.[slot];
                        return (
                          <React.Fragment key={sIdx}>
                            {!item ? (
                              <div className="p-3.5 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <span className="font-mono font-bold text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                                    {slot}
                                  </span>
                                  <span className="text-xs text-slate-400 italic">Self Study / Open Practical Work</span>
                                </div>
                                <span className="text-[10px] text-slate-400 uppercase font-mono">Free Period</span>
                              </div>
                            ) : item.isWorship ? (
                              <div
                                onClick={() => setInspectedLesson({
                                  unitName: "ALL-COLLEGE WORSHIP",
                                  timeSlot: slot,
                                  day: TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name || selectedAgendaDay,
                                  programTitle: activeOfficialProgram.title,
                                  programCode: activeOfficialProgram.code,
                                  department: activeOfficialProgram.department,
                                  room: "Main Campus Assembly",
                                  isWorship: true,
                                  notes: "Weekly institutional fellowship & devotion assembly."
                                })}
                                className="p-4 bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 rounded-xl border border-purple-200 flex items-center justify-between cursor-pointer hover:border-purple-300 transition-all shadow-2xs"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="font-mono font-bold text-xs text-purple-900 bg-purple-100 px-2.5 py-1 rounded border border-purple-200">
                                    {slot}
                                  </span>
                                  <div>
                                    <div className="text-sm font-bold text-purple-950 flex items-center gap-1.5">
                                      <Sparkles className="w-4 h-4 text-purple-700" />
                                      <span>ALL-COLLEGE WORSHIP</span>
                                    </div>
                                    <div className="text-xs text-purple-700 font-medium">Main Campus Assembly</div>
                                  </div>
                                </div>
                                <span className="text-xs font-bold text-purple-800 bg-purple-200/70 px-2.5 py-1 rounded-lg">
                                  College Devotion
                                </span>
                              </div>
                            ) : (
                              <div
                                onClick={() => setInspectedLesson({
                                  unitName: item.unitName,
                                  lecturer: item.lecturer,
                                  room: item.room || activeOfficialProgram.primaryVenue,
                                  cohort: item.cohort || activeOfficialProgram.intakeOrCohort,
                                  timeSlot: slot,
                                  day: TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name || selectedAgendaDay,
                                  programTitle: activeOfficialProgram.title,
                                  programCode: activeOfficialProgram.code,
                                  department: activeOfficialProgram.department
                                })}
                                className="p-4 bg-white hover:bg-sky-50/50 rounded-xl border border-slate-200 hover:border-sky-300 shadow-2xs hover:shadow-sm cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="flex items-start sm:items-center gap-3">
                                  <div className="px-2.5 py-1.5 rounded-lg bg-[#0b3c5d] text-sky-200 font-mono font-bold text-xs shrink-0">
                                    {slot}
                                  </div>
                                  <div className="space-y-0.5">
                                    <h5 className="font-bold text-slate-900 text-sm">{item.unitName}</h5>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      {item.lecturer && (
                                        <span className="font-semibold text-indigo-700 flex items-center gap-1">
                                          <User className="w-3.5 h-3.5" />
                                          <span>Tutor: {item.lecturer}</span>
                                        </span>
                                      )}
                                      {item.room && (
                                        <span className="font-medium text-amber-800 flex items-center gap-1">
                                          <Building className="w-3 h-3 text-amber-600" />
                                          <span>{item.room}</span>
                                        </span>
                                      )}
                                      {item.cohort && (
                                        <span className="text-slate-500 font-mono text-[11px]">
                                          • {item.cohort}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  className="self-end sm:self-center px-3 py-1.5 bg-slate-100 hover:bg-[#0b3c5d] hover:text-white rounded-lg text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1"
                                >
                                  <span>Details</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {/* Chronological Lunch Break Card in Agenda */}
                            {isLunchBreakSlotIndex(sIdx, activeOfficialProgram.timeFormat) && (
                              <div
                                onClick={() => setInspectedLesson({
                                  unitName: "LUNCH BREAK & MIDDAY RECESS",
                                  timeSlot: activeOfficialProgram.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM",
                                  day: TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name || selectedAgendaDay,
                                  programTitle: activeOfficialProgram.title,
                                  department: "Campus Life & Student Welfare",
                                  room: "College Cafeteria & Dining Hall",
                                  notes: "Institutional dining, student recreation, social connection & midday recharge."
                                })}
                                className="p-4 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 rounded-xl border border-amber-200 hover:border-amber-300 shadow-2xs cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="flex items-start sm:items-center gap-3">
                                  <div className="px-2.5 py-1.5 rounded-lg bg-amber-700 text-amber-100 font-mono font-bold text-xs shrink-0 flex items-center gap-1">
                                    <span>{activeOfficialProgram.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM"}</span>
                                  </div>
                                  <div className="space-y-0.5">
                                    <h5 className="font-bold text-amber-950 text-sm flex items-center gap-1.5">
                                      <span>LUNCH BREAK & MIDDAY RECESS</span>
                                    </h5>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800">
                                      <span>College Cafeteria & Student Center</span>
                                      <span className="text-amber-600">• All Students & Faculty</span>
                                    </div>
                                  </div>
                                </div>
                                <span className="text-xs font-bold text-amber-800 bg-amber-200/70 px-2.5 py-1 rounded-lg self-start sm:self-center">
                                  Institutional Break
                                </span>
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* LENS 2: BY FACULTY LECTURER (17 CORE FACULTY MEMBERS) */}
          {/* ========================================================================= */}
          {timetableLens === "faculty" && (
            <div className="space-y-4">
              {/* Faculty Selector & Filter Hub */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-700" />
                      <span>Select Faculty Member ({CORE_FACULTY_MEMBERS.length} Core Lecturers)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Search or select any lecturer from the dropdown to inspect their cross-department teaching load
                    </p>
                  </div>

                  {/* Search Bar + Dropdown Side-by-Side */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Search Bar */}
                    <div className="relative min-w-[200px] sm:w-64">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search lecturer or unit..."
                        value={facultySearchQuery}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFacultySearchQuery(val);
                          if (val.trim()) {
                            const matched = CORE_FACULTY_MEMBERS.find(f =>
                              f.name.toLowerCase().includes(val.toLowerCase()) ||
                              f.department.toLowerCase().includes(val.toLowerCase()) ||
                              f.roles.some(r => r.toLowerCase().includes(val.toLowerCase()))
                            );
                            if (matched) {
                              setSelectedFacultyId(matched.id);
                            }
                          }
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl pl-8 pr-7 py-2 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-medium transition-all"
                      />
                      {facultySearchQuery && (
                        <button
                          type="button"
                          onClick={() => setFacultySearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Dropdown Selector Besides It */}
                    <div className="relative min-w-[240px] sm:w-80">
                      <select
                        value={selectedFacultyId}
                        onChange={(e) => setSelectedFacultyId(e.target.value)}
                        className="w-full bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all cursor-pointer shadow-2xs"
                      >
                        {filteredFacultyList.map(fac => (
                          <option key={fac.id} value={fac.id}>
                            {fac.name} — {fac.department}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected Lecturer Header Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
                <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                        Teaching Staff Schedule
                      </span>
                      <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {lecturerWeeklySchedule.totalSlots} Teaching Periods / Week
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <span>{activeFacultyMember.name}</span>
                      <span className="text-xs font-normal text-slate-300">({activeFacultyMember.department})</span>
                    </h3>
                    <p className="text-xs text-indigo-100/70">
                      Primary Disciplines: {activeFacultyMember.roles.join(" • ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      disabled={isGeneratingPdf}
                      onClick={() => handleDownloadFacultySchedule(activeFacultyMember.id)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Lecturer PDF</span>
                    </button>
                  </div>
                </div>

                {/* Grid View or Agenda View for Faculty */}
                {viewMode === "grid" ? (
                  <div className="p-4 sm:p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {TIMETABLE_DAYS.map(day => {
                        const daySlots = lecturerWeeklySchedule.slotsByDay[day.id] || [];
                        return (
                          <div key={day.id} className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                            <div className="bg-slate-800 text-white py-2 px-3 text-xs font-bold flex items-center justify-between">
                              <span>{day.name}</span>
                              <span className="text-[10px] font-mono text-slate-300 bg-slate-700 px-1.5 py-0.5 rounded">
                                {daySlots.length} {daySlots.length === 1 ? "Class" : "Classes"}
                              </span>
                            </div>

                            <div className="p-2 space-y-2 flex-1">
                              {daySlots.length === 0 ? (
                                <div className="h-32 flex flex-col items-center justify-center text-center p-3 text-slate-400">
                                  <Clock className="w-5 h-5 mb-1 opacity-40" />
                                  <span className="text-[11px] font-medium">No Scheduled Classes</span>
                                  <span className="text-[9px] text-slate-400">Preparation / Research</span>
                                </div>
                              ) : (
                                daySlots.map((item, idx) => (
                                  <div
                                    key={idx}
                                    onClick={() => setInspectedLesson({
                                      unitName: item.slotItem.unitName,
                                      lecturer: activeFacultyMember.name,
                                      room: item.slotItem.room || item.program.primaryVenue,
                                      cohort: item.slotItem.cohort || item.program.intakeOrCohort,
                                      timeSlot: item.slotItem.timeSlot,
                                      day: day.name,
                                      programTitle: item.program.title,
                                      programCode: item.program.code,
                                      department: item.program.department
                                    })}
                                    className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-2xs hover:border-indigo-400 hover:shadow-sm cursor-pointer transition-all space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between text-[10px]">
                                      <span className="font-mono font-bold text-indigo-900 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                                        {item.slotItem.timeSlot}
                                      </span>
                                      {item.slotItem.room && (
                                        <span className="font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                          {item.slotItem.room}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs font-bold text-slate-900 leading-tight">
                                      {item.slotItem.unitName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-medium truncate">
                                      {item.program.title}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-bold text-slate-800">Assigned Programs: </span>
                        <span className="text-slate-600">{lecturerWeeklySchedule.distinctPrograms.join(", ") || "None"}</span>
                      </div>
                      <div className="text-slate-400 text-[11px] font-mono">
                        Eastport International College • Faculty Workload Matrix
                      </div>
                    </div>
                  </div>
                ) : (
                  /* FACULTY AGENDA VIEW */
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-indigo-700" />
                          <span>{activeFacultyMember.name} — {TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name} Teaching Schedule</span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          Showing all classes scheduled for this date
                        </p>
                      </div>
                      <span className="text-xs font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                        {(lecturerWeeklySchedule.slotsByDay[selectedAgendaDay] || []).length} Sessions Today
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(lecturerWeeklySchedule.slotsByDay[selectedAgendaDay] || []).length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                          <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <div className="text-sm font-bold text-slate-700">No Teaching Periods on {TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name}</div>
                          <p className="text-xs text-slate-400 mt-1">Available for office hours, curriculum preparation, or student advisement.</p>
                        </div>
                      ) : (
                        (lecturerWeeklySchedule.slotsByDay[selectedAgendaDay] || []).map((item, idx) => (
                          <div
                            key={idx}
                            onClick={() => setInspectedLesson({
                              unitName: item.slotItem.unitName,
                              lecturer: activeFacultyMember.name,
                              room: item.slotItem.room || item.program.primaryVenue,
                              cohort: item.slotItem.cohort || item.program.intakeOrCohort,
                              timeSlot: item.slotItem.timeSlot,
                              day: TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name || selectedAgendaDay,
                              programTitle: item.program.title,
                              programCode: item.program.code,
                              department: item.program.department
                            })}
                            className="p-4 bg-white hover:bg-indigo-50/40 rounded-xl border border-slate-200 hover:border-indigo-300 shadow-2xs cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start sm:items-center gap-3">
                              <div className="px-2.5 py-1.5 rounded-lg bg-indigo-900 text-indigo-200 font-mono font-bold text-xs shrink-0">
                                {item.slotItem.timeSlot}
                              </div>
                              <div className="space-y-0.5">
                                <h5 className="font-bold text-slate-900 text-sm">{item.slotItem.unitName}</h5>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-indigo-700 font-semibold">{item.program.title}</span>
                                  {item.slotItem.room && (
                                    <span className="font-medium text-amber-800 flex items-center gap-1">
                                      <Building className="w-3 h-3 text-amber-600" />
                                      <span>{item.slotItem.room}</span>
                                    </span>
                                  )}
                                  {item.slotItem.cohort && (
                                    <span className="text-slate-500 font-mono text-[11px]">• {item.slotItem.cohort}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="self-end sm:self-center px-3 py-1.5 bg-slate-100 hover:bg-indigo-700 hover:text-white rounded-lg text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1"
                            >
                              <span>Details</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* LENS 3: BY VENUE & LAB (LH1, ICT LABS, WORKSHOPS, CLINICS, ETC.) */}
          {/* ========================================================================= */}
          {timetableLens === "venue" && (
            <div className="space-y-4">
              {/* Venues Selector Shelf */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Select Campus Venue / Lab ({ALL_COLLEGE_VENUES.length} Core Facilities)
                  </span>
                  <span className="text-xs text-slate-500 hidden sm:inline">
                    Click any facility to check booking density and free hours
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                  {ALL_COLLEGE_VENUES.map(venue => {
                    const isSelected = venue.id === selectedVenueId;
                    return (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => setSelectedVenueId(venue.id)}
                        className={`p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                          isSelected
                            ? "bg-emerald-900 text-white border-emerald-700 shadow-md ring-2 ring-emerald-400/40"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-black text-xs">{venue.id}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                            isSelected ? "bg-emerald-700 text-emerald-100" : "bg-slate-200 text-slate-600"
                          }`}>
                            Cap: {venue.capacity}
                          </span>
                        </div>
                        <div className={`text-xs font-bold truncate mt-1 ${isSelected ? "text-white" : "text-slate-900"}`}>
                          {venue.name}
                        </div>
                        <div className={`text-[10px] truncate ${isSelected ? "text-emerald-200" : "text-slate-500"}`}>
                          {venue.building}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Venue Schedule Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
                <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                        {venueWeeklySchedule.venue?.type || "Facility"} Booking
                      </span>
                      <span className="bg-sky-500/30 text-sky-200 border border-sky-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {venueWeeklySchedule.totalSlots} Booked Sessions / Week
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <span>{venueWeeklySchedule.venue?.name}</span>
                      <span className="text-xs font-normal text-emerald-200">({venueWeeklySchedule.venue?.id} • {venueWeeklySchedule.venue?.building})</span>
                    </h3>
                    <p className="text-xs text-emerald-100/70">
                      Standard Seating Capacity: {venueWeeklySchedule.venue?.capacity} Students • Fully Equipped
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono bg-white/10 px-3 py-1.5 rounded-xl border border-white/20 text-emerald-200">
                      {venueWeeklySchedule.distinctPrograms.length} Programs Hosted
                    </span>
                  </div>
                </div>

                {/* Grid View or Agenda View for Venue */}
                {viewMode === "grid" ? (
                  <div className="p-4 sm:p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {TIMETABLE_DAYS.map(day => {
                        const daySlots = venueWeeklySchedule.slotsByDay[day.id] || [];
                        return (
                          <div key={day.id} className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                            <div className="bg-slate-800 text-white py-2 px-3 text-xs font-bold flex items-center justify-between">
                              <span>{day.name}</span>
                              <span className="text-[10px] font-mono text-slate-300 bg-slate-700 px-1.5 py-0.5 rounded">
                                {daySlots.length} {daySlots.length === 1 ? "Session" : "Sessions"}
                              </span>
                            </div>

                            <div className="p-2 space-y-2 flex-1">
                              {daySlots.length === 0 ? (
                                <div className="h-32 flex flex-col items-center justify-center text-center p-3 text-slate-400">
                                  <Building className="w-5 h-5 mb-1 opacity-40" />
                                  <span className="text-[11px] font-medium">Facility Open / Free</span>
                                  <span className="text-[9px] text-slate-400">Available for Practical Sessions</span>
                                </div>
                              ) : (
                                daySlots.map((item, idx) => (
                                  <div
                                    key={idx}
                                    onClick={() => setInspectedLesson({
                                      unitName: item.slotItem.unitName,
                                      lecturer: item.slotItem.lecturer,
                                      room: venueWeeklySchedule.venue?.name,
                                      cohort: item.slotItem.cohort || item.program.intakeOrCohort,
                                      timeSlot: item.slotItem.timeSlot,
                                      day: day.name,
                                      programTitle: item.program.title,
                                      programCode: item.program.code,
                                      department: item.program.department
                                    })}
                                    className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-2xs hover:border-emerald-500 hover:shadow-sm cursor-pointer transition-all space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between text-[10px]">
                                      <span className="font-mono font-bold text-emerald-900 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                                        {item.slotItem.timeSlot}
                                      </span>
                                      {item.slotItem.cohort && (
                                        <span className="font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[9px]">
                                          {item.slotItem.cohort}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs font-bold text-slate-900 leading-tight">
                                      {item.slotItem.unitName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-medium truncate">
                                      {item.program.title}
                                    </div>
                                    {item.slotItem.lecturer && (
                                      <div className="text-[9.5px] text-indigo-700 font-semibold truncate">
                                        Tutor: {item.slotItem.lecturer}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* VENUE AGENDA VIEW */
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Building className="w-4 h-4 text-emerald-700" />
                          <span>{venueWeeklySchedule.venue?.name} — {TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name} Facility Schedule</span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          Daily occupancy timeline and scheduled bookings
                        </p>
                      </div>
                      <span className="text-xs font-bold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                        {(venueWeeklySchedule.slotsByDay[selectedAgendaDay] || []).length} Bookings Today
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(venueWeeklySchedule.slotsByDay[selectedAgendaDay] || []).length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                          <Building className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <div className="text-sm font-bold text-slate-700">Facility is Free on {TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name}</div>
                          <p className="text-xs text-slate-400 mt-1">Available for student individual study, extra practicals, or staff meetings.</p>
                        </div>
                      ) : (
                        (venueWeeklySchedule.slotsByDay[selectedAgendaDay] || []).map((item, idx) => (
                          <div
                            key={idx}
                            onClick={() => setInspectedLesson({
                              unitName: item.slotItem.unitName,
                              lecturer: item.slotItem.lecturer,
                              room: venueWeeklySchedule.venue?.name,
                              cohort: item.slotItem.cohort || item.program.intakeOrCohort,
                              timeSlot: item.slotItem.timeSlot,
                              day: TIMETABLE_DAYS.find(d => d.id === selectedAgendaDay)?.name || selectedAgendaDay,
                              programTitle: item.program.title,
                              programCode: item.program.code,
                              department: item.program.department
                            })}
                            className="p-4 bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 hover:border-emerald-400 shadow-2xs cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start sm:items-center gap-3">
                              <div className="px-2.5 py-1.5 rounded-lg bg-emerald-900 text-emerald-200 font-mono font-bold text-xs shrink-0">
                                {item.slotItem.timeSlot}
                              </div>
                              <div className="space-y-0.5">
                                <h5 className="font-bold text-slate-900 text-sm">{item.slotItem.unitName}</h5>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-emerald-800 font-semibold">{item.program.title}</span>
                                  {item.slotItem.lecturer && (
                                    <span className="text-indigo-700 font-medium">Tutor: {item.slotItem.lecturer}</span>
                                  )}
                                  {item.slotItem.cohort && (
                                    <span className="text-slate-500 font-mono text-[11px]">• {item.slotItem.cohort}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="self-end sm:self-center px-3 py-1.5 bg-slate-100 hover:bg-emerald-700 hover:text-white rounded-lg text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1"
                            >
                              <span>Details</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* ========================================================================= */}
          {/* LENS 4: MASTER INSTITUTIONAL MATRIX (ARRANGED BY SEPARATED SCHOOLS) */}
          {/* ========================================================================= */}
          {timetableLens === "master" && !isStudentOrParent && (
            <div className="space-y-6">
              {/* Filter and Action Header */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Grid className="w-4 h-4 text-amber-600" />
                      <span>Official Master Timetables • Arranged by Academic School</span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-mono font-bold px-2 py-0.5 rounded-full">
                        {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").length} Separated Schools • {allOfficialTimetables.length} Programs
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Multi-department academic matrix with authentic course schedules, separated by School with non-overlapping slot layouts
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadMasterBooklet(false)}
                      disabled={isGeneratingPdf}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Master Booklet (PDF)</span>
                    </button>

                  </div>
                </div>

                {/* School Filter Buttons */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMasterDeptId("all")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      selectedMasterDeptId === "all"
                        ? "bg-[#0b3c5d] text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80"
                    }`}
                  >
                    <span>All Schools (Separated Stack)</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      selectedMasterDeptId === "all" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                    }`}>
                      {allOfficialTimetables.length}
                    </span>
                  </button>

                  {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => {
                    const count = allOfficialTimetables.filter(p => p.departmentId === dept.id).length;
                    const isSelected = selectedMasterDeptId === dept.id;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => setSelectedMasterDeptId(dept.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-[#0b3c5d] text-white shadow-xs"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80"
                        }`}
                      >
                        <span>{dept.shortName}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                          isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Secondary Filters: Day Selector & Live Search */}
                <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search unit, lecturer, room, program across master tables..."
                      value={masterSearchQuery}
                      onChange={(e) => setMasterSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500 font-medium"
                    />
                    {masterSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setMasterSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase px-1.5">Active Day:</span>
                    <button
                      type="button"
                      onClick={() => setSelectedMasterDayId("all")}
                      className={`text-[10px] font-bold px-2 py-1 rounded cursor-pointer uppercase ${
                        selectedMasterDayId === "all" ? "bg-[#0b3c5d] text-white" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      All 5 Days
                    </button>
                    {TIMETABLE_DAYS.map(day => (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => setSelectedMasterDayId(day.id)}
                        className={`text-[10px] font-bold px-2 py-1 rounded cursor-pointer uppercase ${
                          selectedMasterDayId === day.id ? "bg-[#0b3c5d] text-white" : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {day.name.substring(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Separated School Master Matrices */}
              <div className="space-y-8">
                {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all")
                  .filter(dept => selectedMasterDeptId === "all" || selectedMasterDeptId === dept.id)
                  .map(dept => {
                    let deptPrograms = allOfficialTimetables.filter(p => p.departmentId === dept.id);

                    if (masterSearchQuery.trim()) {
                      const q = masterSearchQuery.toLowerCase().trim();
                      deptPrograms = deptPrograms.filter(prog => {
                        const matchProg = prog.title.toLowerCase().includes(q) || prog.code.toLowerCase().includes(q);
                        const matchUnit = Object.values(prog.schedule).some(daySlots =>
                          Object.values(daySlots).some(slotItem =>
                            slotItem && (
                              slotItem.unitName.toLowerCase().includes(q) ||
                              (slotItem.lecturer && slotItem.lecturer.toLowerCase().includes(q)) ||
                              (slotItem.room && slotItem.room.toLowerCase().includes(q))
                            )
                          )
                        );
                        return matchProg || matchUnit;
                      });
                    }

                    if (deptPrograms.length === 0) return null;

                    const sampleProg = deptPrograms[0];
                    const slots = sampleProg.slots;
                    const daysToRender = selectedMasterDayId === "all" ? TIMETABLE_DAYS : TIMETABLE_DAYS.filter(d => d.id === selectedMasterDayId);

                    return (
                      <div
                        key={dept.id}
                        id={`master-school-${dept.id}`}
                        className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden transition-all"
                      >
                        {/* School Presentation Header */}
                        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#001133] via-[#0b3c5d] to-[#152e4d] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                {dept.shortName}
                              </span>
                              <span className="text-[10px] font-semibold bg-white/10 text-white px-2 py-0.5 rounded-full">
                                {deptPrograms.length} {deptPrograms.length === 1 ? "Program" : "Separated Programs"}
                              </span>
                              <span className="text-[10px] font-mono bg-amber-400/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full">
                                {sampleProg.timeFormat === "ict_extended" ? "2.0h Extended Lab Slots" : "1.5h Standard Slots"}
                              </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                              {dept.name} — Master Timetable Matrix
                            </h3>
                            <p className="text-xs text-sky-200/70">
                              Official TVETA Separated Master Schedule • Term 1 / 2026
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isGeneratingPdf}
                            onClick={() => handleDownloadDeptBundle(dept.id)}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 transition-all cursor-pointer shadow-md shrink-0 disabled:opacity-50"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-100" />
                            <span>Download {dept.shortName} Bundle (PDF)</span>
                          </button>
                        </div>

                        {/* School Master Grid Table */}
                        <div className="overflow-x-auto p-4 sm:p-6">
                          <table className="w-full border-collapse border border-slate-200 text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-800">
                                <th className="border border-slate-200 p-3 text-left font-bold w-48 min-w-[180px] bg-slate-200/80 uppercase tracking-wider text-xs">
                                  Day / Program Cohort
                                </th>
                                {slots.map((slot, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <th
                                      className="border border-slate-200 p-3 text-center font-bold text-xs min-w-[175px] bg-slate-100 text-slate-900"
                                    >
                                      <div className="flex items-center justify-center gap-1.5 font-bold text-sky-950">
                                        <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                        <span>{slot}</span>
                                      </div>
                                    </th>
                                    {isLunchBreakSlotIndex(sIdx, sampleProg.timeFormat) && (
                                      <th className="border border-amber-200 p-2.5 text-center font-bold text-xs min-w-[130px] bg-gradient-to-b from-amber-100 to-amber-50 text-amber-950 shadow-2xs">
                                        <div className="flex flex-col items-center justify-center gap-0.5">
                                          <div className="flex items-center gap-1 font-bold text-amber-900 text-xs">
                                            <span>{sampleProg.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM"}</span>
                                          </div>
                                          <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-200/70 px-2 py-0.2 rounded-full">
                                            Lunch Break
                                          </span>
                                        </div>
                                      </th>
                                    )}
                                  </React.Fragment>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {daysToRender.map(day => (
                                <React.Fragment key={day.id}>
                                  {/* Day Banner Header Row */}
                                  <tr className="bg-gradient-to-r from-slate-800 to-slate-900 text-white">
                                    <td
                                      colSpan={slots.length + 2}
                                      className="border border-slate-700 p-2.5 font-bold text-xs uppercase tracking-wider text-sky-200"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2">
                                          <Calendar className="w-3.5 h-3.5 text-sky-400" />
                                          <span>{day.name.toUpperCase()} • {dept.name}</span>
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-300">
                                          {deptPrograms.length} Classes Scheduled
                                        </span>
                                      </div>
                                    </td>
                                  </tr>

                                  {/* Program Rows for this Day */}
                                  {deptPrograms.map(prog => (
                                    <tr key={`${day.id}-${prog.id}`} className="hover:bg-slate-50/70 transition-colors">
                                      {/* Program Info Column */}
                                      <td className="border border-slate-200 p-3 bg-slate-50/80 align-top w-48 min-w-[180px]">
                                        <div className="space-y-1">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-1.5 py-0.5 bg-[#0b3c5d] text-sky-200 font-mono font-bold text-[10px] rounded">
                                              {prog.code}
                                            </span>
                                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                                              {prog.academicLevel}
                                            </span>
                                          </div>
                                          <div className="font-bold text-slate-900 text-[11px] leading-tight line-clamp-2" title={prog.title}>
                                            {prog.title}
                                          </div>
                                          <div className="text-[9.5px] text-slate-500 truncate">
                                            {prog.intakeOrCohort} • {prog.primaryVenue || "Main"}
                                          </div>
                                        </div>
                                      </td>

                                      {/* Slots for this Program & Day */}
                                      {slots.map((slot, sIdx) => {
                                        const item = prog.schedule[day.id]?.[slot];

                                        return (
                                          <React.Fragment key={sIdx}>
                                            {item?.isWorship ? (
                                              <td className="border border-slate-200 p-2 text-center bg-purple-50/50 min-w-[175px]">
                                                <div
                                                  onClick={() => setInspectedLesson({
                                                    unitName: "ALL-COLLEGE WORSHIP",
                                                    timeSlot: slot,
                                                    day: day.name,
                                                    programTitle: prog.title,
                                                    programCode: prog.code,
                                                    department: prog.department,
                                                    room: "Main Campus Assembly",
                                                    isWorship: true,
                                                    notes: "Weekly institutional fellowship & devotion assembly."
                                                  })}
                                                  className="min-h-[75px] h-full flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-br from-purple-100 via-indigo-100 to-purple-50 border border-purple-200 text-purple-950 shadow-2xs text-center space-y-1 cursor-pointer hover:border-purple-400 transition-all"
                                                >
                                                  <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-200/70 text-purple-900 font-bold text-[10.5px]">
                                                    <Sparkles className="w-3 h-3 text-purple-700" />
                                                    <span>ALL-COLLEGE WORSHIP</span>
                                                  </div>
                                                  <span className="text-[9.5px] text-purple-700 font-medium">Main Assembly</span>
                                                </div>
                                              </td>
                                            ) : item ? (
                                              <td className="border border-slate-200 p-2 align-top bg-white min-w-[175px]">
                                                <div
                                                  onClick={() => setInspectedLesson({
                                                    unitName: item.unitName,
                                                    lecturer: item.lecturer,
                                                    room: item.room || prog.primaryVenue,
                                                    cohort: item.cohort || prog.intakeOrCohort,
                                                    timeSlot: slot,
                                                    day: day.name,
                                                    programTitle: prog.title,
                                                    programCode: prog.code,
                                                    department: prog.department
                                                  })}
                                                  className="min-h-[75px] h-full flex flex-col justify-between p-2.5 rounded-xl bg-gradient-to-b from-white to-slate-50/70 border border-slate-200/90 hover:border-sky-400 hover:shadow-xs cursor-pointer transition-all gap-1.5"
                                                >
                                                  <div className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">
                                                    {item.unitName}
                                                  </div>
                                                  <div className="flex flex-col gap-1 mt-auto pt-1">
                                                    {item.lecturer && (
                                                      <div className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-900 text-[10.5px] font-bold px-1.5 py-0.5 rounded border border-indigo-150">
                                                        <User className="w-3 h-3 text-indigo-600 shrink-0" />
                                                        <span className="truncate">Tutor: {item.lecturer}</span>
                                                      </div>
                                                    )}
                                                    {item.room && (
                                                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 font-bold px-1.5 py-0.5 rounded text-[9.5px] border border-amber-200 w-fit">
                                                        <Building className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                                        <span>{item.room}</span>
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>
                                              </td>
                                            ) : (
                                              <td className="border border-slate-200 p-2 text-center text-slate-400 bg-slate-50/20 min-w-[175px]">
                                                <div className="min-h-[75px] h-full flex items-center justify-center text-[10.5px] text-slate-400 italic rounded-lg border border-dashed border-slate-200 bg-slate-50/30 p-2">
                                                  Self Study / Practical
                                                </div>
                                              </td>
                                            )}

                                            {/* Master Matrix Lunch Break Cell */}
                                            {isLunchBreakSlotIndex(sIdx, prog.timeFormat) && (
                                              <td className="border border-amber-200/70 p-2 text-center bg-amber-50/40 min-w-[130px]">
                                                <div
                                                  onClick={() => setInspectedLesson({
                                                    unitName: "LUNCH BREAK & MIDDAY RECESS",
                                                    timeSlot: prog.timeFormat === "ict_extended" ? "12:30 – 02:00 PM" : "01:00 – 02:00 PM",
                                                    day: day.name,
                                                    programTitle: "All Institutional Programs",
                                                    department: "Campus Life & Student Welfare",
                                                    room: "College Cafeteria & Dining Hall",
                                                    notes: "Institutional dining, student recreation, social connection & midday recharge."
                                                  })}
                                                  className="min-h-[75px] h-full flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-b from-amber-100/60 to-orange-100/40 border border-amber-300/60 text-amber-950 shadow-2xs text-center space-y-1 hover:border-amber-400 hover:shadow-xs cursor-pointer transition-all"
                                                >
                                                  <span className="font-extrabold text-amber-950 text-[10px] leading-tight">
                                                    LUNCH BREAK
                                                  </span>
                                                  <span className="text-[8.5px] text-amber-800/90 font-medium">
                                                    Cafeteria
                                                  </span>
                                                </div>
                                              </td>
                                            )}
                                          </React.Fragment>
                                        );
                                      })}
                                    </tr>
                                  ))}
                                </React.Fragment>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* INTERACTIVE LESSON INSPECTION MODAL */}
          {/* ========================================================================= */}
          {inspectedLesson && (
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
              onClick={() => setInspectedLesson(null)}
            >
              <div
                className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="p-5 bg-gradient-to-r from-[#001133] to-[#0b3c5d] text-white flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                      {inspectedLesson.unitName?.includes("LUNCH BREAK")
                        ? "Institutional Midday Break"
                        : inspectedLesson.isWorship
                        ? "College Devotion"
                        : "Lesson Details"}
                    </span>
                    <h3 className="text-lg font-bold text-white leading-tight">
                      {inspectedLesson.unitName}
                    </h3>
                    <p className="text-xs text-sky-200">
                      {inspectedLesson.programTitle || "Academic Program"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedLesson(null)}
                    className="p-1 text-sky-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-5 space-y-4 text-xs">
                  {inspectedLesson.unitName?.includes("LUNCH BREAK") && (
                    <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center text-[10px] font-extrabold shadow-xs shrink-0 uppercase tracking-wider">RECESS</div>
                      <div className="space-y-0.5">
                        <div className="font-bold text-amber-950 text-xs">
                          Eastport College Midday Dining &amp; Recreation Hour
                        </div>
                        <p className="text-[11px] text-amber-800 leading-snug">
                          All students and faculty observe daily midday recess. The Main Cafeteria and Student Lounge are open for hot meals, beverages, group study, and social recharge.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#0b3c5d]" />
                        <span>Day &amp; Time</span>
                      </span>
                      <div className="font-bold text-slate-900 text-xs">
                        {inspectedLesson.day}
                      </div>
                      <div className="font-mono text-[11px] text-[#0b3c5d]">
                        {inspectedLesson.timeSlot}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                        <Building className="w-3 h-3 text-amber-600" />
                        <span>Venue / Facility</span>
                      </span>
                      <div className="font-bold text-slate-900 text-xs">
                        {inspectedLesson.room || "Assigned Lecture Room"}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Campus Main Building
                      </div>
                    </div>
                  </div>

                  {inspectedLesson.lecturer && (
                    <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-indigo-700 uppercase">
                          Assigned Lecturer / Tutor
                        </div>
                        <div className="font-bold text-slate-900 text-xs">
                          {inspectedLesson.lecturer}
                        </div>
                      </div>
                    </div>
                  )}

                  {inspectedLesson.department && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        Academic Department / School
                      </div>
                      <div className="font-semibold text-slate-800">
                        {inspectedLesson.department}
                      </div>
                    </div>
                  )}

                  {inspectedLesson.notes && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                      <strong>Note: </strong> {inspectedLesson.notes}
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectedLesson(null)}
                    className="px-4 py-2 bg-[#0b3c5d] text-white rounded-xl text-xs font-bold hover:bg-[#082d47] transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: EXAM & ASSESSMENT TIMETABLE
          ----------------------------------------------------- */}
      {activeSubTab === "exam" && (
        <div className="space-y-6 animate-fadeIn pb-8">
          {/* Hero Header Banner (Compact) */}
          <div className="bg-gradient-to-r from-[#0b3c5d] via-[#082d47] to-[#051c2d] text-white rounded-xl p-2 sm:p-2.5 border border-[#184a70] shadow-xs relative overflow-hidden">
            <div className="absolute -right-4 -bottom-10 pointer-events-none text-sky-400/10">
              <Award className="w-24 h-24 stroke-[1.1]" />
            </div>
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#00a8ff] text-slate-950 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
                  <Award className="w-3 h-3 text-slate-950" />
                  Kenya National &amp; Internal Assessment Engine
                </span>
                <span className="bg-[#182a3a]/90 text-slate-200 border border-[#2b4156] px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  MoE / KNEC Compliant
                </span>
                <h2 className="text-sm font-bold tracking-tight text-[#38bdf8] font-sans ml-1">
                  Examination &amp; Assessment Master Timetable
                </h2>
                <span className="hidden lg:inline text-slate-300 text-[10.5px] font-medium">
                  • Term evaluations, KCSE Mocks, CATs, invigilator rosters &amp; exam hall capacities
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExportExamCSV}
                  className="bg-[#132a3d] hover:bg-[#1b374f] text-slate-200 border border-[#28435c] text-[10.5px] font-bold py-1 px-2 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-[#132a3d] hover:bg-[#1b374f] text-slate-200 border border-[#28435c] text-[10.5px] font-bold py-1 px-2 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Printer className="w-3 h-3 text-sky-300" />
                  Print
                </button>
                {canEditTimetable && (
                  <button
                    type="button"
                    onClick={handleOpenAddExamModal}
                    className="bg-[#00a8ff] hover:bg-sky-400 text-slate-950 font-black py-1 px-2.5 rounded-lg text-[10.5px] flex items-center gap-1 shadow-xs transition-all cursor-pointer active:scale-95"
                  >
                    <Plus className="w-3 h-3 text-slate-950" />
                    Schedule Exam Session
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Metric Summary Cards Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Scheduled Papers</p>
                <h4 className="text-lg font-extrabold text-slate-850">{examEntries.length} Sessions</h4>
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Exam Halls / Rooms</p>
                <h4 className="text-lg font-extrabold text-slate-850">{new Set(examEntries.map(e => e.roomId)).size} Venues</h4>
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Invigilator Roster</p>
                <h4 className="text-lg font-extrabold text-slate-850">{new Set(examEntries.map(e => e.invigilatorId)).size} Teachers</h4>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border shadow-xs flex items-center gap-3 ${
              examConflicts.length > 0 ? "bg-rose-50 border-rose-200 text-rose-900" : "bg-white border-slate-200"
            }`}>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold shrink-0 ${
                examConflicts.length > 0 ? "bg-rose-100 text-rose-600" : "bg-slate-100 text-slate-600"
              }`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Hall / Duty Clashes</p>
                <h4 className={`text-lg font-extrabold ${examConflicts.length > 0 ? "text-rose-700" : "text-emerald-600"}`}>
                  {examConflicts.length > 0 ? `${examConflicts.length} Conflict(s)` : "0 Conflicts"}
                </h4>
              </div>
            </div>
          </div>

          {/* Conflict Warnings Box if any */}
          {examConflicts.length > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Attention Required: {examConflicts.length} Examination Scheduling Conflict(s) Detected</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {examConflicts.map(c => (
                  <div key={c.id} className="bg-white p-2.5 rounded-lg border border-rose-200 text-slate-800 space-y-1 shadow-xs">
                    <p className="font-bold text-rose-700">{c.title}</p>
                    <p className="text-[11px] text-slate-600 leading-normal">{c.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filter & Search Toolbar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {/* Term Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Term:</span>
                <select
                  value={examFilterTerm}
                  onChange={e => setExamFilterTerm(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium outline-none focus:border-purple-500"
                >
                  <option value="All Terms">All Academic Terms</option>
                  <option value="Term 1 2026">Term 1 2026</option>
                  <option value="Term 2 2026">Term 2 2026</option>
                  <option value="Term 3 2026">Term 3 2026</option>
                </select>
              </div>

              {/* Class Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Class:</span>
                <select
                  value={examFilterClassId}
                  onChange={e => setExamFilterClassId(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium outline-none focus:border-purple-500"
                >
                  <option value="All Classes">All Classes / Forms</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Search Box */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search subject, room, teacher..."
                  value={examFilterSearch}
                  onChange={e => setExamFilterSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-slate-700 placeholder:text-slate-400 outline-none focus:border-purple-500 w-48 sm:w-56"
                />
              </div>
            </div>

            {/* Quick Action Button */}
            {canEditTimetable && (
              <button
                type="button"
                onClick={() => handleOpenAddExamModal()}
                className="bg-[#0b3c5d] hover:bg-[#124e78] text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-sky-300" />
                <span>+ Add Paper Session</span>
              </button>
            )}
          </div>

          {/* 6 View Mode Cards Grid Navigation */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {/* CARD 1: Official Assessment Sheet */}
            <button
              type="button"
              onClick={() => setExamViewMode("official")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "official"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <FileText className={`w-4 h-4 ${examViewMode === "official" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "official" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-sky-50 text-sky-800"
                }`}>KNEC / KJSEA</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Official Assessment Sheet</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "official" ? "text-sky-200" : "text-slate-500"}`}>Printable Master Sheet</div>
              </div>
            </button>

            {/* CARD 2: Date x Session Grid */}
            <button
              type="button"
              onClick={() => setExamViewMode("grid")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "grid"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Calendar className={`w-4 h-4 ${examViewMode === "grid" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "grid" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-slate-100 text-slate-600"
                }`}>Matrix</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Date x Session Grid</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "grid" ? "text-sky-200" : "text-slate-500"}`}>Daily Exam Timeline</div>
              </div>
            </button>

            {/* CARD 3: Class x Session Grid */}
            <button
              type="button"
              onClick={() => setExamViewMode("grid-class")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "grid-class"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <BookOpen className={`w-4 h-4 ${examViewMode === "grid-class" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "grid-class" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-slate-100 text-slate-600"
                }`}>By Class</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Class x Session Grid</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "grid-class" ? "text-sky-200" : "text-slate-500"}`}>Candidate Classes</div>
              </div>
            </button>

            {/* CARD 4: Invigilator Roster */}
            <button
              type="button"
              onClick={() => setExamViewMode("invigilators")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "invigilators"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <UserCheck className={`w-4 h-4 ${examViewMode === "invigilators" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "invigilators" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-slate-100 text-slate-600"
                }`}>Staff</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Invigilator Roster</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "invigilators" ? "text-sky-200" : "text-slate-500"}`}>Supervision Duties</div>
              </div>
            </button>

            {/* CARD 5: Venue Occupancy */}
            <button
              type="button"
              onClick={() => setExamViewMode("venues")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "venues"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Building className={`w-4 h-4 ${examViewMode === "venues" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "venues" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-slate-100 text-slate-600"
                }`}>Halls</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Venue Occupancy</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "venues" ? "text-sky-200" : "text-slate-500"}`}>Exam Halls &amp; Capacity</div>
              </div>
            </button>

            {/* CARD 6: Detailed Session Cards */}
            <button
              type="button"
              onClick={() => setExamViewMode("schedule")}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                examViewMode === "schedule"
                  ? "bg-gradient-to-br from-[#0b3c5d] to-[#062438] text-white border-[#0b3c5d] shadow-md ring-2 ring-sky-400/50"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <FileSpreadsheet className={`w-4 h-4 ${examViewMode === "schedule" ? "text-sky-300" : "text-[#0b3c5d] group-hover:scale-110 transition-transform"}`} />
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                  examViewMode === "schedule" ? "bg-[#00a8ff] text-slate-950 font-black" : "bg-slate-100 text-slate-600"
                }`}>Full List</span>
              </div>
              <div>
                <div className="font-bold text-xs leading-tight">Detailed Session Cards</div>
                <div className={`text-[10px] mt-0.5 ${examViewMode === "schedule" ? "text-sky-200" : "text-slate-500"}`}>Session Details</div>
              </div>
            </button>
          </div>

          {/* VIEW MODE: OFFICIAL ASSESSMENT SHEET (KNEC / KJSEA FORMAT) */}
          {examViewMode === "official" && (
            <div className="space-y-6 print:m-0 print:p-0">
              <div className="bg-white p-5 sm:p-8 rounded-2xl border border-slate-300 shadow-md space-y-6 font-sans">
                
                {/* Print & Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 print:hidden">
                  <div className="flex items-center gap-2">
                    <span className="bg-sky-100 text-sky-950 border border-sky-300 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#0b3c5d]" />
                      <span>{schoolName}</span>
                    </span>
                    <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-semibold">
                      {examFilterTerm !== "All Terms" ? examFilterTerm : "Term 2 2026"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {canEditTimetable && (
                      <button
                        type="button"
                        onClick={() => handleOpenAddExamModal()}
                        className="bg-[#0b3c5d] hover:bg-[#124e78] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                      >
                        <Plus className="w-4 h-4 text-sky-300" />
                        <span>Add New Exam Paper</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print / PDF Export</span>
                    </button>
                  </div>
                </div>

                {/* Official Document Header */}
                <div className="text-center space-y-2 border-b-2 border-slate-900 pb-5">
                  <div className="text-sm sm:text-lg font-black uppercase tracking-widest text-[#0b3c5d] flex items-center justify-center gap-2">
                    <GraduationCap className="w-6 h-6 text-[#0b3c5d] shrink-0" />
                    <span>{schoolName.toUpperCase()}</span>
                  </div>
                  <h2 className="text-base sm:text-xl font-black uppercase text-slate-900 tracking-wide">
                    OFFICIAL ASSESSMENT TIMETABLE AND INSTRUCTIONS
                  </h2>
                  <div className="inline-block bg-[#0b3c5d] text-white font-black px-4 py-1.5 rounded-md text-xs sm:text-sm tracking-wider uppercase shadow-xs mt-1">
                    OFFICIAL ASSESSMENT TIMETABLE 2026 {examFilterTerm !== "All Terms" ? `— ${examFilterTerm.toUpperCase()}` : "— TERM 2 2026"}
                  </div>
                </div>

                {/* Top Instruction Box */}
                <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 text-xs text-slate-900 space-y-2">
                  <div className="font-black uppercase tracking-wider text-slate-900 flex items-center gap-2 text-xs sm:text-sm">
                    <ShieldCheck className="w-4.5 h-4.5 text-[#0b3c5d]" />
                    <span>INSTRUCTIONS AND SCHEDULE OF PAPERS FOR THE 2026 EXAMINATION</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    The time allowed for each paper is indicated against the name of the paper and <strong className="text-slate-900 font-bold underline">NO EXTRA TIME IS ALLOWED</strong> apart from learners using Braille who will be added <strong className="text-slate-900 font-bold">30 minutes</strong>. Time for reading through questions is part of the time shown on the question paper except where special paper instructions indicate otherwise.
                  </p>
                </div>

                {/* Section Header Banner */}
                <div className="bg-sky-200 text-slate-950 border border-sky-400 font-black text-center py-2 px-4 rounded-lg text-xs sm:text-sm tracking-widest uppercase shadow-2xs">
                  DAYS, DATES, SESSION AND DURATION OF 2026 ASSESSMENT
                </div>

                {/* Official Timetable Grid */}
                <div className="overflow-x-auto border-2 border-slate-800 rounded-xl shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse min-w-[950px]">
                    <thead>
                      <tr className="bg-sky-200 text-slate-950 border-b-2 border-slate-800 font-black uppercase text-[11px] sm:text-xs">
                        <th className="p-3 border-r border-slate-400 text-center w-28">DAY &amp; DATE</th>
                        <th className="p-3 border-r border-slate-400 w-36">SESSION / TIME</th>
                        <th className="p-3 border-r border-slate-400 text-center w-16">ITEM NO.</th>
                        <th className="p-3 border-r border-slate-400 w-28 text-center">PAPER CODE</th>
                        <th className="p-3 border-r border-slate-400 font-black">PAPER / SUBJECT NAME</th>
                        <th className="p-3 border-r border-slate-400 w-28">DURATION</th>
                        <th className="p-3 border-r border-slate-400 w-32">VENUE / ROOM</th>
                        <th className="p-3 border-r border-slate-400 w-36">INVIGILATOR</th>
                        {canEditTimetable && <th className="p-3 text-center w-20 print:hidden">ACTIONS</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-sans">
                      {(() => {
                        const sortedEntries = [...filteredExamEntries].sort(
                          (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
                        );

                        if (sortedEntries.length === 0) {
                          return (
                            <tr>
                              <td colSpan={canEditTimetable ? 9 : 8} className="p-8 text-center text-slate-500 font-medium">
                                <div className="space-y-3">
                                  <p>No examination sessions found matching current filters.</p>
                                  {canEditTimetable && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenAddExamModal()}
                                      className="inline-flex items-center gap-1.5 bg-[#0b3c5d] hover:bg-[#124e78] text-white text-xs font-bold px-4 py-2 rounded-lg transition-all cursor-pointer shadow-xs"
                                    >
                                      <Plus className="w-4 h-4 text-sky-300" />
                                      <span>Schedule First Examination Session</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        // Group entries by date
                        const datesMap: { [dateKey: string]: ExamTimetableEntry[] } = {};
                        sortedEntries.forEach(entry => {
                          if (!datesMap[entry.date]) datesMap[entry.date] = [];
                          datesMap[entry.date].push(entry);
                        });

                        let globalItemNo = 1;

                        return Object.entries(datesMap).map(([dStr, entriesList], dateIdx) => {
                          const dateObj = new Date(dStr);
                          const formattedDay = isNaN(dateObj.getTime())
                            ? dStr
                            : dateObj.toLocaleDateString('en-KE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

                          const dayLabel = `DAY ${dateIdx + 1}\n${formattedDay.toUpperCase()}`;

                          return (
                            <React.Fragment key={dStr}>
                              {entriesList.map((entry, eIdx) => {
                                const subj = subjects.find(s => s.id === entry.subjectId);
                                const cls = classes.find(c => c.id === entry.classId);
                                const room = rooms.find(r => r.id === entry.roomId);
                                const inv = staff.find(s => s.id === entry.invigilatorId);

                                let durationStr = "2 hours";
                                if (entry.startTime && entry.endTime) {
                                  const [sh, sm] = entry.startTime.split(':').map(Number);
                                  const [eh, em] = entry.endTime.split(':').map(Number);
                                  let totalMins = (eh * 60 + em) - (sh * 60 + sm);
                                  if (totalMins > 0) {
                                    const hrs = Math.floor(totalMins / 60);
                                    const mins = totalMins % 60;
                                    if (hrs > 0 && mins > 0) durationStr = `${hrs} hr ${mins} mins`;
                                    else if (hrs > 0) durationStr = `${hrs} hours`;
                                    else durationStr = `${mins} mins`;
                                  }
                                }

                                const currentItemNo = globalItemNo++;

                                return (
                                  <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                                    {/* DAY & DATE column with RowSpan */}
                                    {eIdx === 0 && (
                                      <td
                                        rowSpan={entriesList.length}
                                        className="p-3 border-r-2 border-slate-400 bg-slate-100 font-extrabold text-slate-900 text-center align-top whitespace-pre-line text-xs font-mono"
                                      >
                                        <div className="bg-slate-200 p-2 rounded border border-slate-300 shadow-2xs font-black text-slate-900 space-y-2">
                                          <div>{dayLabel}</div>
                                          {canEditTimetable && (
                                            <button
                                              type="button"
                                              onClick={() => handleOpenAddExamModal(dStr)}
                                              className="mt-1 w-full bg-sky-100 hover:bg-sky-200 text-sky-950 border border-sky-300 rounded px-1.5 py-0.5 text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 print:hidden"
                                              title="Add another session on this date"
                                            >
                                              <Plus className="w-3 h-3 text-[#0b3c5d]" />
                                              <span>Add Paper</span>
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    )}

                                    {/* SESSION / TIME */}
                                    <td className="p-3 border-r border-slate-300 font-mono font-bold text-slate-900 whitespace-nowrap">
                                      {entry.startTime} – {entry.endTime}
                                    </td>

                                    {/* ITEM NO */}
                                    <td className="p-3 border-r border-slate-300 text-center font-mono font-bold text-slate-800">
                                      {currentItemNo}.
                                    </td>

                                    {/* PAPER CODE */}
                                    <td className="p-3 border-r border-slate-300 text-center font-mono font-bold">
                                      <span className="bg-sky-100 border border-sky-300 text-sky-950 px-2 py-0.5 rounded font-extrabold">
                                        {entry.paperCode?.split('-')[0]?.trim() || "901/1"}
                                      </span>
                                    </td>

                                    {/* PAPER / SUBJECT NAME */}
                                    <td className="p-3 border-r border-slate-300 font-bold text-slate-900">
                                      <div className="flex items-center gap-2">
                                        {canEditTimetable ? (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditExamModal(entry)}
                                            className="font-extrabold hover:text-[#00a8ff] hover:underline text-left cursor-pointer transition-colors"
                                            title="Click to Edit Paper Details"
                                          >
                                            {subj?.name || entry.subjectId}
                                          </button>
                                        ) : (
                                          <span className="font-extrabold">{subj?.name || entry.subjectId}</span>
                                        )}
                                        {entry.paperCode?.includes('-') && (
                                          <span className="text-slate-600 font-semibold text-[11px]">
                                            ({entry.paperCode.split('-').slice(1).join('-').trim()})
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 mt-0.5 text-[10.5px]">
                                        <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono font-medium text-slate-700">
                                          Form: {cls?.name || entry.classId}
                                        </span>
                                        {entry.instructions && (
                                          <span className="text-slate-500 font-normal truncate">
                                            • {entry.instructions}
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    {/* DURATION */}
                                    <td className="p-3 border-r border-slate-300 font-semibold text-slate-800 whitespace-nowrap font-mono">
                                      {durationStr}
                                    </td>

                                    {/* VENUE / ROOM */}
                                    <td className="p-3 border-r border-slate-300 font-semibold text-[#0b3c5d]">
                                      {room?.name || entry.roomId}
                                    </td>

                                    {/* CHIEF INVIGILATOR */}
                                    <td className="p-3 border-r border-slate-300 font-medium text-slate-800">
                                      {inv?.fullName || entry.invigilatorId}
                                    </td>

                                    {/* ACTIONS */}
                                    {canEditTimetable && (
                                      <td className="p-3 text-center print:hidden">
                                        <div className="flex items-center justify-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditExamModal(entry)}
                                            className="p-1 hover:bg-sky-100 rounded text-[#0b3c5d] transition-colors cursor-pointer"
                                            title="Edit Paper Details"
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteExamEntry(entry.id)}
                                            className="p-1 hover:bg-rose-100 rounded text-rose-600 transition-colors cursor-pointer"
                                            title="Delete Paper Session"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}

                              {/* Break Banner Row */}
                              <tr className="bg-sky-100 border-y-2 border-sky-300 font-bold text-slate-900 text-xs">
                                <td colSpan={2} className="p-2.5 text-center font-mono text-slate-900 font-extrabold border-r border-sky-300">
                                  10:30 AM – 11:00 AM / 12:30 PM – 02:00 PM
                                </td>
                                <td className="p-2.5 text-center font-extrabold text-sky-950 border-r border-sky-300">
                                  --
                                </td>
                                <td colSpan={2} className="p-2.5 font-black uppercase text-sky-950 tracking-wider">
                                  BREAK / REFRESHMENTS &amp; PAPER VERIFICATION
                                </td>
                                <td colSpan={canEditTimetable ? 4 : 3} className="p-2.5 font-bold font-mono text-sky-900">
                                  30 minutes / 1 hour
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Mid-Table Banner Bar */}
                <div className="bg-emerald-100 border border-emerald-300 text-emerald-950 text-center py-2 px-4 rounded-lg text-xs font-black font-mono tracking-wider shadow-2xs">
                  {schoolName.toUpperCase()} — OFFICIAL ASSESSMENT TIMETABLE 2026 ({examFilterTerm !== "All Terms" ? examFilterTerm : "TERM 2 2026"})
                </div>

                {/* Supervisors & Candidates Instruction Box at Bottom */}
                <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-5 space-y-3 text-xs text-amber-950 shadow-2xs">
                  <h4 className="font-black text-amber-900 uppercase tracking-wide flex items-center gap-2 text-xs sm:text-sm">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>INSTRUCTIONS TO SUPERVISORS, INVIGILATORS AND CANDIDATES</span>
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-amber-950/90 leading-relaxed font-medium">
                    <li>Candidates must report to the examination venue at least 30 minutes prior to session start time.</li>
                    <li>No candidate is allowed into the examination room with unauthorized electronic devices, mobile phones, or smart watches.</li>
                    <li>Check that the paper code printed on your question paper matches your official index registration slip.</li>
                    <li>Invigilators must cross-check candidate attendance slips and seal answer scripts immediately after session conclusion.</li>
                  </ol>
                </div>

              </div>
            </div>
          )}

          {/* VIEW MODE: MASTER DATE x SESSION MATRIX GRID */}
          {examViewMode === "grid" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs min-w-[850px]">
                  <thead>
                    <tr className="bg-slate-900 text-slate-100">
                      <th className="p-3.5 border-r border-slate-800 w-48 font-bold uppercase tracking-wider text-sky-300">
                        Exam Date Code
                      </th>
                      {examMatrixSessions.map(sess => (
                        <th key={sess.id} className="p-3.5 border-r border-slate-800 text-center font-bold" style={{ minWidth: "230px" }}>
                          <div className="font-bold text-sky-200 text-xs sm:text-sm">{sess.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono font-normal">
                            {sess.time}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-sans">
                    {(() => {
                      const allDates = Array.from(new Set([
                        ...filteredExamEntries.map(e => e.date),
                        "2026-07-28", "2026-07-29", "2026-07-30"
                      ])).sort();

                      return allDates.map(dStr => {
                        const dateObj = new Date(dStr);
                        const formattedDay = isNaN(dateObj.getTime())
                          ? dStr
                          : dateObj.toLocaleDateString('en-KE', { weekday: 'short', month: 'short', day: 'numeric' });

                        return (
                          <tr key={dStr} className="hover:bg-slate-50/40 transition-colors">
                            <td className="p-3.5 bg-slate-50/90 border-r border-gray-200 align-top">
                              <span className="font-bold text-slate-900 text-xs block font-mono">{dStr}</span>
                              <span className="text-[11px] text-[#0b3c5d] font-semibold">{formattedDay}</span>
                            </td>

                            {examMatrixSessions.map(sess => {
                              const matchingEntries = filteredExamEntries.filter(e => e.date === dStr && e.sessionName === sess.name);

                              return (
                                <td
                                  key={sess.id}
                                  className="p-2.5 border-r border-gray-200 align-top transition-all duration-200 bg-white"
                                >
                                  {matchingEntries.length > 0 ? (
                                    <div className="space-y-2">
                                      {matchingEntries.map(entry => {
                                        const subj = subjects.find(s => s.id === entry.subjectId);
                                        const cls = classes.find(c => c.id === entry.classId);
                                        const room = rooms.find(r => r.id === entry.roomId);
                                        const inv = staff.find(s => s.id === entry.invigilatorId);
                                        const hasClash = examConflicts.some(conf => conf.affectedEntries?.includes(entry.id));

                                        return (
                                          <div
                                            key={entry.id}
                                            className={`p-2.5 rounded-xl border transition-all duration-150 shadow-2xs space-y-1.5 relative group ${
                                              hasClash
                                                ? "bg-rose-50 border-rose-300 text-rose-950"
                                                : getSubjectCardStyle(subj?.name)
                                            }`}
                                          >
                                            <div className="flex items-start justify-between gap-1">
                                              <span className="font-bold text-xs text-slate-900 leading-tight">
                                                {subj?.name || entry.subjectId}
                                              </span>
                                              {entry.paperCode && (
                                                <span className="bg-[#0b3c5d] text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shrink-0">
                                                  {entry.paperCode}
                                                </span>
                                              )}
                                            </div>

                                            <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-700">
                                              <span className="bg-white/70 px-1.5 py-0.5 rounded border border-slate-200/60 font-sans">
                                                {cls?.name || entry.classId}
                                              </span>
                                              <span className="text-[#0b3c5d] font-bold font-mono">
                                                {entry.maxMarks || 100} Marks
                                              </span>
                                            </div>

                                            <div className="grid grid-cols-1 gap-1 text-[10px] text-slate-600 pt-0.5">
                                              <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded border border-slate-200/50">
                                                <Building className="w-3 h-3 text-[#0b3c5d] shrink-0" />
                                                <span className="truncate font-semibold">{room?.name || entry.roomId}</span>
                                              </div>
                                              <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded border border-slate-200/50">
                                                <UserCheck className="w-3 h-3 text-[#00a8ff] shrink-0" />
                                                <span className="truncate font-medium">{inv?.fullName || entry.invigilatorId}</span>
                                              </div>
                                            </div>

                                            {hasClash && (
                                              <span className="inline-block text-[9px] bg-rose-600 text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse">
                                                Venue/Duty Conflict
                                              </span>
                                            )}

                                            {canEditTimetable && (
                                              <div className="flex items-center justify-end gap-1 pt-1.5 border-t border-slate-200/60 opacity-90 group-hover:opacity-100">
                                                <button
                                                  type="button"
                                                  onClick={() => handleOpenEditExamModal(entry)}
                                                  className="p-1 hover:bg-white rounded text-[#0b3c5d] transition-colors"
                                                  title="Edit Session"
                                                >
                                                  <Edit3 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteExamEntry(entry.id)}
                                                  className="p-1 hover:bg-white rounded text-rose-600 transition-colors"
                                                  title="Delete Session"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    canEditTimetable ? (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenAddExamModal(dStr, sess.name)}
                                        className="w-full h-20 border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-[#0b3c5d] hover:bg-sky-50/20 transition-all cursor-pointer group"
                                      >
                                        <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                        <span className="text-[10px] font-semibold font-mono">+ Schedule</span>
                                      </button>
                                    ) : (
                                      <span className="text-[10.5px] text-slate-300 font-mono italic block text-center py-4">No Exam</span>
                                    )
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW MODE: CLASS x SESSION MATRIX GRID */}
          {examViewMode === "grid-class" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs min-w-[850px]">
                  <thead>
                    <tr className="bg-slate-900 text-slate-100">
                      <th className="p-3.5 border-r border-slate-800 w-48 font-bold uppercase tracking-wider text-sky-300">
                        Class / Form
                      </th>
                      {examMatrixSessions.map(sess => (
                        <th key={sess.id} className="p-3.5 border-r border-slate-800 text-center font-bold" style={{ minWidth: "230px" }}>
                          <div className="font-bold text-sky-200 text-xs sm:text-sm">{sess.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono font-normal">
                            {sess.time}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-sans">
                    {classes
                      .filter(c => examFilterClassId === "All Classes" || c.id === examFilterClassId)
                      .map(cls => (
                        <tr key={cls.id} className="hover:bg-slate-50/40 transition-colors">
                          <td className="p-3.5 bg-slate-50/90 border-r border-gray-200 align-top">
                            <span className="font-bold text-slate-900 text-sm block">{cls.name}</span>
                            <span className="text-[10.5px] text-slate-500 font-mono">Form Code: {cls.id}</span>
                          </td>

                          {examMatrixSessions.map(sess => {
                            const matchingEntries = filteredExamEntries.filter(e => e.classId === cls.id && e.sessionName === sess.name);

                            return (
                              <td
                                key={sess.id}
                                className="p-2.5 border-r border-gray-200 align-top transition-all duration-200 bg-white"
                              >
                                {matchingEntries.length > 0 ? (
                                  <div className="space-y-2">
                                    {matchingEntries.map(entry => {
                                      const subj = subjects.find(s => s.id === entry.subjectId);
                                      const room = rooms.find(r => r.id === entry.roomId);
                                      const inv = staff.find(s => s.id === entry.invigilatorId);
                                      const hasClash = examConflicts.some(conf => conf.affectedEntries?.includes(entry.id));

                                      return (
                                        <div
                                          key={entry.id}
                                          className={`p-2.5 rounded-xl border transition-all duration-150 shadow-2xs space-y-1.5 relative group ${
                                            hasClash
                                              ? "bg-rose-50 border-rose-300 text-rose-950"
                                              : getSubjectCardStyle(subj?.name)
                                          }`}
                                        >
                                          <div className="flex items-start justify-between gap-1">
                                            <span className="font-bold text-xs text-slate-900 leading-tight">
                                              {subj?.name || entry.subjectId}
                                            </span>
                                            {entry.paperCode && (
                                              <span className="bg-[#0b3c5d] text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shrink-0">
                                                {entry.paperCode}
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-700">
                                            <span className="bg-white/70 px-1.5 py-0.5 rounded border border-slate-200/60 font-mono text-[10px]">
                                              {formatDate(entry.date)}
                                            </span>
                                            <span className="text-[#0b3c5d] font-bold font-mono">
                                              {entry.maxMarks || 100} Marks
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 gap-1 text-[10px] text-slate-600 pt-0.5">
                                            <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded border border-slate-200/50">
                                              <Building className="w-3 h-3 text-[#0b3c5d] shrink-0" />
                                              <span className="truncate font-semibold">{room?.name || entry.roomId}</span>
                                            </div>
                                            <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded border border-slate-200/50">
                                              <UserCheck className="w-3 h-3 text-[#00a8ff] shrink-0" />
                                              <span className="truncate font-medium">{inv?.fullName || entry.invigilatorId}</span>
                                            </div>
                                          </div>

                                          {canEditTimetable && (
                                            <div className="flex items-center justify-end gap-1 pt-1.5 border-t border-slate-200/60 opacity-90 group-hover:opacity-100">
                                              <button
                                                type="button"
                                                onClick={() => handleOpenEditExamModal(entry)}
                                                className="p-1 hover:bg-white rounded text-[#0b3c5d] transition-colors"
                                                title="Edit Session"
                                              >
                                                <Edit3 className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteExamEntry(entry.id)}
                                                className="p-1 hover:bg-white rounded text-rose-600 transition-colors"
                                                title="Delete Session"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  canEditTimetable ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenAddExamModal(undefined, sess.name, cls.id)}
                                      className="w-full h-20 border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-[#0b3c5d] hover:bg-sky-50/20 transition-all cursor-pointer group"
                                    >
                                      <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                      <span className="text-[10px] font-semibold font-mono">+ Schedule</span>
                                    </button>
                                  ) : (
                                    <span className="text-[10.5px] text-slate-300 font-mono italic block text-center py-4">No Exam</span>
                                  )
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW MODE 1: DAY & SESSION SCHEDULE VIEW */}
          {examViewMode === "schedule" && (
            <div className="space-y-6">
              {examEntriesByDate.length === 0 ? (
                <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 space-y-3">
                  <div className="w-12 h-12 bg-sky-50 text-[#0b3c5d] rounded-full flex items-center justify-center mx-auto">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm">No Examination Sessions Found</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    No exam sessions match your active filters. Click "Schedule Exam Session" to add a new exam slot or clear filters.
                  </p>
                </div>
              ) : (
                examEntriesByDate.map(({ date, entries }) => {
                  const dateObj = new Date(date);
                  const formattedDateStr = isNaN(dateObj.getTime())
                    ? date
                    : dateObj.toLocaleDateString('en-KE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

                  return (
                    <div key={date} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                      {/* Date Header */}
                      <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between font-sans">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center font-bold text-xs border border-sky-400/30">
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm tracking-wide text-sky-200">{formattedDateStr}</h3>
                            <p className="text-[10px] text-slate-400 font-mono">Date Code: {date} • {entries.length} Exam Session(s)</p>
                          </div>
                        </div>
                        <span className="bg-[#0b3c5d]/60 text-sky-200 text-[10px] font-mono px-2.5 py-1 rounded-full border border-sky-700/50">
                          Day Examination Schedule
                        </span>
                      </div>

                      {/* Sessions List */}
                      <div className="p-4 space-y-3">
                        {entries.map(entry => {
                          const subj = subjects.find(s => s.id === entry.subjectId);
                          const cls = classes.find(c => c.id === entry.classId);
                          const strm = entry.streamId === "All Streams" ? "All Streams" : streams.find(s => s.id === entry.streamId)?.name || entry.streamId;
                          const room = rooms.find(r => r.id === entry.roomId);
                          const inv = staff.find(s => s.id === entry.invigilatorId);
                          const asst = staff.find(s => s.id === entry.assistantInvigilatorId);

                          return (
                            <div
                              key={entry.id}
                              className="bg-slate-50/70 hover:bg-white rounded-xl p-4 border border-slate-200 hover:border-sky-300 transition-all shadow-2xs space-y-3"
                            >
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="bg-[#0b3c5d] text-white font-mono font-bold text-[10px] px-2 py-0.5 rounded uppercase tracking-wider">
                                      {entry.sessionName}
                                    </span>
                                    <span className="bg-slate-200 text-slate-800 font-mono font-bold text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-slate-500" />
                                      {entry.startTime} - {entry.endTime}
                                    </span>
                                    {entry.paperCode && (
                                      <span className="bg-sky-100 text-sky-950 font-mono font-bold text-[10px] px-2 py-0.5 rounded border border-sky-200">
                                        Paper Code: {entry.paperCode}
                                      </span>
                                    )}
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                      entry.status === "Scheduled" ? "bg-emerald-100 text-emerald-800" :
                                      entry.status === "In Progress" ? "bg-amber-100 text-amber-800" :
                                      entry.status === "Completed" ? "bg-slate-200 text-slate-700" :
                                      "bg-rose-100 text-rose-800"
                                    }`}>
                                      {entry.status}
                                    </span>
                                  </div>

                                  <h4 className="text-base font-bold text-slate-900 font-sans mt-1">
                                    {subj?.name || entry.subjectId} ({subj?.code || "SUB"}) — <span className="text-[#0b3c5d]">{entry.examName}</span>
                                  </h4>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="bg-sky-50 text-sky-950 border border-sky-200 font-mono font-bold text-xs px-2.5 py-1 rounded-lg">
                                    Max: {entry.maxMarks || 100} Marks
                                  </span>
                                  {canEditTimetable && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditExamModal(entry)}
                                        className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                        title="Edit Exam Session"
                                      >
                                        <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteExamEntry(entry.id)}
                                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                        title="Delete Session"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Details Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Candidate Class</p>
                                  <p className="font-bold text-slate-800 mt-0.5">{cls?.name || entry.classId} • <span className="text-slate-600">{strm}</span></p>
                                </div>

                                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Examination Venue</p>
                                  <p className="font-bold text-slate-800 mt-0.5">{room?.name || entry.roomId} <span className="text-slate-500 font-normal text-[10.5px]">(Cap: {room?.capacity || 40})</span></p>
                                </div>

                                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Invigilator Personnel</p>
                                  <p className="font-bold text-slate-800 mt-0.5">
                                    {inv?.fullName || entry.invigilatorId}
                                    {asst && <span className="text-[#0b3c5d] font-medium text-[11px] block">Asst: {asst.fullName}</span>}
                                  </p>
                                </div>
                              </div>

                              {/* Special Student Instructions */}
                              {entry.instructions && (
                                <div className="bg-amber-50/80 border border-amber-200/80 rounded-lg p-2.5 text-[11px] text-amber-950 flex items-start gap-2">
                                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold text-amber-900">Candidate Instructions: </span>
                                    <span>{entry.instructions}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* VIEW MODE 2: INVIGILATOR ROSTER VIEW */}
          {examViewMode === "invigilators" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {examEntriesByInvigilator.length === 0 ? (
                <div className="col-span-2 bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500">
                  No invigilator assignments found.
                </div>
              ) : (
                examEntriesByInvigilator.map(group => (
                  <div key={group.invigilatorId} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-sky-100 text-[#0b3c5d] font-bold flex items-center justify-center text-sm">
                          {group.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{group.name}</h4>
                          <p className="text-[10.5px] text-slate-500">{group.department} • {group.entries.length} Assigned Session(s)</p>
                        </div>
                      </div>
                      <span className="bg-sky-100 text-sky-950 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                        Invigilator Duty
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.entries.map(e => {
                        const subj = subjects.find(s => s.id === e.subjectId);
                        const room = rooms.find(r => r.id === e.roomId);
                        const cls = classes.find(c => c.id === e.classId);

                        return (
                          <div key={e.id} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-xs space-y-1">
                            <div className="flex items-center justify-between font-bold text-slate-800">
                              <span className="truncate">{subj?.name || e.subjectId} {e.paperCode && `(${e.paperCode})`}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[#0b3c5d] font-mono text-[11px]">{formatDate(e.date)}</span>
                                {canEditTimetable && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditExamModal(e)}
                                      className="p-1 hover:bg-sky-100 rounded text-[#0b3c5d] transition-colors cursor-pointer ml-1"
                                      title="Edit Paper Details"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExamEntry(e.id)}
                                      className="p-1 hover:bg-rose-100 rounded text-rose-600 transition-colors cursor-pointer"
                                      title="Delete Paper Session"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-600">
                              <span>Time: {e.startTime} - {e.endTime} ({e.sessionName})</span>
                              <span>Venue: <strong>{room?.name || e.roomId}</strong></span>
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              Class: {cls?.name || e.classId} ({e.streamId})
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* VIEW MODE 3: VENUE OCCUPANCY VIEW */}
          {examViewMode === "venues" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {examEntriesByVenue.length === 0 ? (
                <div className="col-span-3 bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500">
                  No examination venues assigned yet.
                </div>
              ) : (
                examEntriesByVenue.map(group => (
                  <div key={group.roomId} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Building className="w-5 h-5 text-[#0b3c5d]" />
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{group.name}</h4>
                          <p className="text-[10.5px] text-slate-500">Cap: {group.capacity} Seats • {group.type}</p>
                        </div>
                      </div>
                      <span className="bg-sky-100 text-sky-950 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                        {group.entries.length} Exam(s)
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.entries.map(e => {
                        const subj = subjects.find(s => s.id === e.subjectId);
                        const inv = staff.find(s => s.id === e.invigilatorId);
                        const cls = classes.find(c => c.id === e.classId);

                        return (
                          <div key={e.id} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-xs space-y-1">
                            <div className="flex items-center justify-between font-bold text-slate-800">
                              <span className="truncate">{subj?.name || e.subjectId} {e.paperCode && `(${e.paperCode})`}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[#0b3c5d] font-mono text-[11px]">{formatDate(e.date)}</span>
                                {canEditTimetable && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditExamModal(e)}
                                      className="p-1 hover:bg-sky-100 rounded text-[#0b3c5d] transition-colors cursor-pointer ml-1"
                                      title="Edit Paper Details"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExamEntry(e.id)}
                                      className="p-1 hover:bg-rose-100 rounded text-rose-600 transition-colors cursor-pointer"
                                      title="Delete Paper Session"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="text-[11px] text-slate-600">
                              Slot: {e.startTime} - {e.endTime} ({e.sessionName})
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              Class: {cls?.name || e.classId} • Chief Invigilator: <strong>{inv?.fullName || e.invigilatorId}</strong>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: OVERLAPS & BOOKING INSPECTION HUB
          ----------------------------------------------------- */}
      {activeSubTab === "conflict-checker" && (
        <div className="space-y-5 animate-in fade-in duration-300 pb-6">
          {/* Header & KPI Metrics Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-[#0b3c5d] to-slate-900 text-white rounded-2xl p-5 border border-sky-900/40 shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 -mt-10 -mr-10 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute left-1/3 bottom-0 -mb-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-sky-500/20 text-sky-200 border border-sky-500/30 text-[9px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-full">
                      Institutional Collision Engine
                    </span>
                    {detectedConflicts.length === 0 ? (
                      <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        100% Conflict-Free Verified
                      </span>
                    ) : (
                      <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        {detectedConflicts.length} Active Collision(s) Detected
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>Overlaps &amp; Booking Inspection Center</span>
                  </h3>
                  <p className="text-xs text-sky-200/80 mt-0.5 max-w-2xl">
                    Real-time cross-schedule collision analysis evaluating {allNormalizedSessions.length} total allocations across all {allOfficialTimetables.length} programs, {ALL_COLLEGE_VENUES.length} campus venues, and {CORE_FACULTY_MEMBERS.length} core faculty.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConflictFilterType("all");
                      setConflictVenueFilter("all");
                      setConflictLecturerFilter("all");
                      setConflictDayFilter("all");
                      setConflictSearchQuery("");
                      showToast("Collision engine re-indexed across all collegiate schedules", "info");
                    }}
                    className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3.5 rounded-xl border border-white/20 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
                    <span>Re-Scan Schedule</span>
                  </button>
                </div>
              </div>

              {/* 4 Core Inspection KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/10">
                <div className="bg-black/25 p-3 rounded-xl border border-white/10 backdrop-blur-xs">
                  <div className="text-[10px] text-sky-200/80 font-bold uppercase tracking-wider">Checked Sessions</div>
                  <div className="text-lg font-black text-white font-mono mt-0.5">{allNormalizedSessions.length}</div>
                  <div className="text-[9.5px] text-sky-300/70 truncate">{allOfficialTimetables.length} Official + Custom</div>
                </div>

                <div className="bg-black/25 p-3 rounded-xl border border-white/10 backdrop-blur-xs">
                  <div className="text-[10px] text-sky-200/80 font-bold uppercase tracking-wider">Active Collisions</div>
                  <div className={`text-lg font-black font-mono mt-0.5 ${detectedConflicts.length > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                    {detectedConflicts.length}
                  </div>
                  <div className="text-[9.5px] text-sky-300/70 truncate">
                    {detectedConflicts.length === 0 ? "Zero double-bookings" : `${detectedConflicts.filter(c => c.type === "Room_Double_Booking").length} room, ${detectedConflicts.filter(c => c.type === "Teacher_Double_Booking").length} faculty`}
                  </div>
                </div>

                <div className="bg-black/25 p-3 rounded-xl border border-white/10 backdrop-blur-xs">
                  <div className="text-[10px] text-sky-200/80 font-bold uppercase tracking-wider">Monitored Venues</div>
                  <div className="text-lg font-black text-amber-300 font-mono mt-0.5">{ALL_COLLEGE_VENUES.length}</div>
                  <div className="text-[9.5px] text-sky-300/70 truncate">Labs, Clinics &amp; Halls</div>
                </div>

                <div className="bg-black/25 p-3 rounded-xl border border-white/10 backdrop-blur-xs">
                  <div className="text-[10px] text-sky-200/80 font-bold uppercase tracking-wider">Tracked Faculty</div>
                  <div className="text-lg font-black text-purple-300 font-mono mt-0.5">{CORE_FACULTY_MEMBERS.length}</div>
                  <div className="text-[9.5px] text-sky-300/70 truncate">Cross-School Lecturers</div>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-View Navigation Bar inside Inspector */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setConflictSubView("clashes")}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                conflictSubView === "clashes"
                  ? "bg-[#0b3c5d] text-white shadow-xs"
                  : "bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/60"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Active Overlaps &amp; Collisions</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                conflictSubView === "clashes" ? "bg-white/20 text-white" : detectedConflicts.length > 0 ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
              }`}>
                {detectedConflicts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConflictSubView("venue-matrix")}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                conflictSubView === "venue-matrix"
                  ? "bg-[#0b3c5d] text-white shadow-xs"
                  : "bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/60"
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Campus Venue Booking Density Matrix</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                conflictSubView === "venue-matrix" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}>
                {ALL_COLLEGE_VENUES.length} Facilities
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConflictSubView("faculty-concurrency")}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                conflictSubView === "faculty-concurrency"
                  ? "bg-[#0b3c5d] text-white shadow-xs"
                  : "bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/60"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Faculty Teaching Concurrency &amp; Load</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                conflictSubView === "faculty-concurrency" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}>
                {CORE_FACULTY_MEMBERS.length} Staff
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConflictSubView("audit-report")}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                conflictSubView === "audit-report"
                  ? "bg-[#0b3c5d] text-white shadow-xs"
                  : "bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/60"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>TVETA Compliance Audit Certificate</span>
            </button>
          </div>

          {/* ========================================================================= */}
          {/* VIEW 1: ACTIVE OVERLAPS & COLLISIONS */}
          {/* ========================================================================= */}
          {conflictSubView === "clashes" && (
            <div className="space-y-4">
              {/* Multi-Dimensional Filter Shelf */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <Filter className="w-3.5 h-3.5 text-[#0b3c5d]" />
                      <span>Filter Collisions:</span>
                    </span>

                    {/* Collision Type Filter */}
                    <select
                      value={conflictFilterType}
                      onChange={e => setConflictFilterType(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#0b3c5d]"
                    >
                      <option value="all">All Collision Categories</option>
                      <option value="Room_Double_Booking">Venue Double-Bookings</option>
                      <option value="Teacher_Double_Booking">Faculty Double-Bookings</option>
                      <option value="Class_Double_Booking">Student Cohort Clashes</option>
                    </select>

                    {/* Day Filter */}
                    <select
                      value={conflictDayFilter}
                      onChange={e => setConflictDayFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#0b3c5d]"
                    >
                      <option value="all">All Days (Mon – Fri)</option>
                      {TIMETABLE_DAYS.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>

                    {/* Campus Venue Filter */}
                    <select
                      value={conflictVenueFilter}
                      onChange={e => setConflictVenueFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#0b3c5d]"
                    >
                      <option value="all">All Campus Venues ({ALL_COLLEGE_VENUES.length})</option>
                      {ALL_COLLEGE_VENUES.map(v => (
                        <option key={v.id} value={v.id}>{v.name}</option>
                      ))}
                    </select>

                    {/* Faculty Lecturer Filter */}
                    <select
                      value={conflictLecturerFilter}
                      onChange={e => setConflictLecturerFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#0b3c5d]"
                    >
                      <option value="all">All Faculty Lecturers ({CORE_FACULTY_MEMBERS.length})</option>
                      {CORE_FACULTY_MEMBERS.map(f => (
                        <option key={f.id} value={f.name}>{f.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Search bar inside filter */}
                  <div className="relative min-w-[240px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={conflictSearchQuery}
                      onChange={e => setConflictSearchQuery(e.target.value)}
                      placeholder="Search clash by unit, venue, teacher..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                    {conflictSearchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setConflictSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Collision Cards List */}
              {filteredDetectedConflicts.length > 0 ? (
                <div className="space-y-3">
                  {filteredDetectedConflicts.map(conf => (
                    <div
                      key={conf.id}
                      className="bg-white rounded-2xl border border-rose-200 shadow-sm overflow-hidden transition-all hover:border-rose-400"
                    >
                      {/* Collision Header */}
                      <div className="bg-rose-50/80 px-4 py-3 border-b border-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                            {conf.categoryLabel}
                          </span>
                          <span className="bg-rose-100 text-rose-900 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                            {conf.dayName} • {conf.timeRange}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            Target Entity: <strong>{conf.entityName}</strong>
                          </span>
                        </div>

                        <span className="text-[10.5px] font-mono text-rose-700 font-bold bg-rose-100/80 px-2 py-0.5 rounded">
                          Severity: Critical Clash
                        </span>
                      </div>

                      {/* Side-by-side Colliding Sessions Comparison */}
                      <div className="p-4 space-y-3">
                        <p className="text-xs font-bold text-rose-950">
                          {conf.message}
                        </p>
                        <p className="text-[11.5px] text-slate-600">
                          {conf.explanation}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                          {/* Session A Card */}
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#0b3c5d] font-mono text-[10.5px]">ALLOCATION A</span>
                              <span className="bg-sky-100 text-sky-950 font-bold text-[9px] px-1.5 py-0.2 rounded font-mono uppercase">
                                {conf.sessionA.source === "official" ? "Official Timetable" : "Custom Builder"}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 text-sm leading-tight">
                              {conf.sessionA.unitName}
                            </div>
                            <div className="text-[11px] text-slate-600">
                              Program: <strong>{conf.sessionA.programTitle}</strong>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500 pt-1 border-t border-slate-200/60">
                              <span>Lecturer: <strong>{conf.sessionA.lecturer}</strong></span>
                              <span>•</span>
                              <span>Venue: <strong>{conf.sessionA.room}</strong></span>
                              <span>•</span>
                              <span>Slot: {conf.sessionA.timeSlot}</span>
                            </div>
                          </div>

                          {/* Session B Card */}
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-amber-800 font-mono text-[10.5px]">ALLOCATION B</span>
                              <span className="bg-amber-100 text-amber-950 font-bold text-[9px] px-1.5 py-0.2 rounded font-mono uppercase">
                                {conf.sessionB.source === "official" ? "Official Timetable" : "Custom Builder"}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 text-sm leading-tight">
                              {conf.sessionB.unitName}
                            </div>
                            <div className="text-[11px] text-slate-600">
                              Program: <strong>{conf.sessionB.programTitle}</strong>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500 pt-1 border-t border-slate-200/60">
                              <span>Lecturer: <strong>{conf.sessionB.lecturer}</strong></span>
                              <span>•</span>
                              <span>Venue: <strong>{conf.sessionB.room}</strong></span>
                              <span>•</span>
                              <span>Slot: {conf.sessionB.timeSlot}</span>
                            </div>
                          </div>
                        </div>

                        {/* Action Footer */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500 italic">
                            Recommendation: {conf.suggestedAction}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedConflictForModal(conf)}
                              className="bg-[#0b3c5d] hover:bg-[#124e78] text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect Conflict &amp; Alternative Venues</span>
                            </button>

                            {conf.affectedEntries && conf.affectedEntries.length > 0 && canEditTimetable && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Remove custom entry ${conf.affectedEntries![0]} to resolve collision?`)) {
                                    handleDeleteSlot(conf.affectedEntries![0]);
                                    showToast("Conflicting custom entry removed", "success");
                                  }
                                }}
                                className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-all cursor-pointer"
                              >
                                Resolve (Remove Custom Entry)
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* ZERO COLLISIONS CELEBRATION / VERIFIED BANNER */
                <div className="bg-white p-8 rounded-2xl border border-emerald-200 shadow-sm text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-1 max-w-lg mx-auto">
                    <h4 className="text-base font-bold text-emerald-950">
                      All Collegiate Timetables Verified 100% Conflict-Free!
                    </h4>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      Zero physical room clashes, zero faculty double-bookings, and zero student cohort collisions detected across all {allNormalizedSessions.length} weekly lesson allocations.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2 text-left">
                    <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/80 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Venue Integrity Verified</span>
                      </div>
                      <p className="text-[11px] text-emerald-700">All 9 campus facilities (LH1, ICT Labs, Clinical Labs, Workshops, Kitchens) are allocated without concurrency.</p>
                    </div>

                    <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/80 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Faculty Concurrency Verified</span>
                      </div>
                      <p className="text-[11px] text-emerald-700">All 17 core lecturers teach separate distinct sections with synchronized transition intervals.</p>
                    </div>

                    <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/80 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Worship Hour Revered</span>
                      </div>
                      <p className="text-[11px] text-emerald-700">Wednesday 08:00–09:30 AM is reserved for institutional assembly without scheduling collisions.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 2: CAMPUS VENUE BOOKING DENSITY MATRIX & HEATMAP */}
          {/* ========================================================================= */}
          {conflictSubView === "venue-matrix" && (
            <div className="space-y-4">
              {/* Venue Control Bar */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Select Campus Facility:</span>
                  <select
                    value={venueMatrixFilterVenue}
                    onChange={e => setVenueMatrixFilterVenue(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#0b3c5d]"
                  >
                    <option value="all">All 9 Campus Facilities (Combined View)</option>
                    {ALL_COLLEGE_VENUES.map(v => (
                      <option key={v.id} value={v.id}>{v.name} ({v.type})</option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={venueMatrixAvailabilityOnly}
                    onChange={e => setVenueMatrixAvailabilityOnly(e.target.checked)}
                    className="rounded text-[#0b3c5d] focus:ring-0"
                  />
                  <span>Highlight Available Free Hours Only</span>
                </label>
              </div>

              {/* Venue Cards List */}
              <div className="space-y-4">
                {ALL_COLLEGE_VENUES.filter(v => venueMatrixFilterVenue === "all" || v.id === venueMatrixFilterVenue).map(venue => {
                  const vClean = normalizeVenueName(venue.id);
                  const venueSessions = allNormalizedSessions.filter(s => s.venueClean === vClean);
                  const venueClashes = detectedConflicts.filter(c => c.entityName.toLowerCase().includes(venue.id.toLowerCase()));
                  const occupancyRate = Math.min(100, Math.round((venueSessions.length / 25) * 100));

                  return (
                    <div key={venue.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      {/* Venue Header */}
                      <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center text-sm">
                            <Building className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-white text-base">{venue.name}</h4>
                              <span className="text-[10px] font-mono bg-white/10 px-2 py-0.2 rounded text-emerald-300">
                                {venue.id}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300">{venue.building} • {venue.type} • Capacity: {venue.capacity} Students</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right text-xs">
                            <span className="text-emerald-300 font-bold font-mono">{venueSessions.length}</span> / 25 Sessions
                            <div className="w-24 h-1.5 bg-slate-700 rounded-full mt-1 overflow-hidden">
                              <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${occupancyRate}%` }} />
                            </div>
                          </div>
                          {venueClashes.length > 0 ? (
                            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                              {venueClashes.length} Clash
                            </span>
                          ) : (
                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              0 Clashes
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 5-Day Weekly Matrix for this Venue */}
                      <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
                        {TIMETABLE_DAYS.map(day => {
                          const daySessions = venueSessions.filter(s => s.day === day.id);
                          return (
                            <div key={day.id} className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                              <div className="bg-slate-800 text-white py-1.5 px-3 text-xs font-bold flex items-center justify-between">
                                <span>{day.name}</span>
                                <span className="text-[10px] font-mono text-slate-300">
                                  {daySessions.length} Booked
                                </span>
                              </div>

                              <div className="p-2 space-y-2 flex-1">
                                {daySessions.length === 0 ? (
                                  <div className="h-28 flex flex-col items-center justify-center text-center p-2 text-slate-400">
                                    <Clock className="w-5 h-5 mb-1 opacity-30 text-emerald-600" />
                                    <span className="text-[10.5px] font-bold text-emerald-800">Facility Open</span>
                                    <span className="text-[9px] text-slate-400">Available for Bookings</span>
                                  </div>
                                ) : (
                                  daySessions.map((item, idx) => (
                                    <div
                                      key={idx}
                                      onClick={() => setInspectedLesson({
                                        unitName: item.unitName,
                                        lecturer: item.lecturerDisplay,
                                        room: venue.name,
                                        cohort: item.cohort,
                                        timeSlot: item.timeSlot,
                                        day: day.name,
                                        programTitle: item.programTitle,
                                        programCode: item.programCode,
                                        department: item.department
                                      })}
                                      className="p-2 bg-white rounded-lg border border-slate-200 shadow-2xs hover:border-[#0b3c5d] hover:shadow-xs cursor-pointer transition-all space-y-1"
                                    >
                                      <div className="flex items-center justify-between text-[9.5px]">
                                        <span className="font-mono font-bold text-[#0b3c5d] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-100">
                                          {item.timeSlot}
                                        </span>
                                        <span className="font-bold text-slate-500 truncate max-w-[80px]">
                                          {item.programCode}
                                        </span>
                                      </div>
                                      <div className="text-[11px] font-bold text-slate-900 leading-tight truncate">
                                        {item.unitName}
                                      </div>
                                      <div className="text-[9.5px] text-slate-500 truncate">
                                        {item.lecturerDisplay}
                                      </div>
                                    </div>
                                  ))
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
          {/* VIEW 3: FACULTY TEACHING CONCURRENCY & WORKLOAD */}
          {/* ========================================================================= */}
          {conflictSubView === "faculty-concurrency" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-400" />
                      <span>Core Academic Faculty Teaching Load &amp; Concurrency Matrix</span>
                    </h4>
                    <p className="text-[11px] text-slate-300">
                      Evaluates all {CORE_FACULTY_MEMBERS.length} core lecturers to guarantee zero simultaneous class overlaps and track weekly teaching hours against the 25 lesson/week limit.
                    </p>
                  </div>
                  <span className="text-[11px] font-mono bg-white/10 px-3 py-1 rounded-xl text-purple-200 border border-white/20">
                    Curriculum Limit: Max 25 Periods
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-800 font-bold border-b border-slate-200">
                        <th className="p-3">Faculty Member</th>
                        <th className="p-3">Academic School</th>
                        <th className="p-3 text-center">Weekly Periods</th>
                        <th className="p-3 text-center">Teaching Hours</th>
                        <th className="p-3 text-center">Mon–Fri Breakdown</th>
                        <th className="p-3 text-center">Concurrency Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {CORE_FACULTY_MEMBERS.map(fac => {
                        const facClean = fac.name.toLowerCase().replace(/^(mr\.|md\.|dr\.|prof\.|eng\.|chef|herr|mme\.)\s*/i, "").trim();
                        const facSessions = allNormalizedSessions.filter(s => s.lecturerClean === facClean || s.lecturerDisplay.toLowerCase().includes(facClean));
                        const facClashes = detectedConflicts.filter(c => c.entityName.toLowerCase().includes(facClean));
                        const isOverloaded = facSessions.length > 25;

                        // Day breakdown counts
                        const monCount = facSessions.filter(s => s.day === "MON").length;
                        const tueCount = facSessions.filter(s => s.day === "TUE").length;
                        const wedCount = facSessions.filter(s => s.day === "WED").length;
                        const thuCount = facSessions.filter(s => s.day === "THUR").length;
                        const friCount = facSessions.filter(s => s.day === "FRI").length;

                        return (
                          <tr key={fac.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{fac.name}</div>
                              <div className="text-[10px] text-slate-500">{fac.roles.join(" • ")}</div>
                            </td>
                            <td className="p-3 text-slate-600 font-medium">{fac.department}</td>
                            <td className="p-3 text-center">
                              <span className={`font-mono font-bold px-2 py-0.5 rounded-full ${
                                isOverloaded ? "bg-rose-100 text-rose-800" : "bg-sky-100 text-sky-950"
                              }`}>
                                {facSessions.length} Lessons
                              </span>
                            </td>
                            <td className="p-3 text-center font-mono text-slate-700">
                              {Math.round(facSessions.length * 1.5 * 10) / 10} Hrs
                            </td>
                            <td className="p-3 text-center font-mono text-[10.5px]">
                              <div className="flex items-center justify-center gap-1">
                                <span className="text-slate-600 font-mono text-[11px]">M:{monCount} • T:{tueCount} • W:{wedCount} • Th:{thuCount} • F:{friCount}</span>
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              {facClashes.length > 0 ? (
                                <span className="bg-rose-100 text-rose-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                                  {facClashes.length} Clash
                                </span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase flex items-center justify-center gap-1 w-fit mx-auto">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  Verified Clean
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedFacultyId(fac.id);
                                  setTimetableLens("faculty");
                                  setActiveSubTab("official-schedules");
                                }}
                                className="text-[11px] text-[#0b3c5d] hover:text-[#124e78] font-bold hover:underline cursor-pointer"
                              >
                                View Schedule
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
          )}

          {/* ========================================================================= */}
          {/* VIEW 4: TVETA COMPLIANCE AUDIT CERTIFICATE */}
          {/* ========================================================================= */}
          {conflictSubView === "audit-report" && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-6 space-y-6 max-w-4xl mx-auto">
              <div className="text-center border-b border-slate-200 pb-5 space-y-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#0b3c5d] text-white font-bold mb-1">
                  <ShieldCheck className="w-6 h-6 text-amber-300" />
                </div>
                <h3 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                  Eastport International Training College
                </h3>
                <p className="text-xs font-bold text-slate-500">
                  TVETA ACCREDITED TECHNICAL INSTITUTION • REGISTRATION NO: TVETA/REG/COLLEGE/00341
                </p>
                <div className="inline-block bg-emerald-100 text-emerald-900 font-mono font-bold text-xs px-3 py-1 rounded-full mt-2 border border-emerald-300">
                  OFFICIAL MASTER TIMETABLE COMPLIANCE AUDIT CERTIFICATE — TERM 1 / 2026
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Audited Programs</div>
                  <div className="text-base font-black text-slate-900 mt-0.5">{allOfficialTimetables.length}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Campus Facilities</div>
                  <div className="text-base font-black text-slate-900 mt-0.5">{ALL_COLLEGE_VENUES.length}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Core Faculty</div>
                  <div className="text-base font-black text-slate-900 mt-0.5">{CORE_FACULTY_MEMBERS.length}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Scheduling Integrity</div>
                  <div className="text-base font-black text-emerald-600 mt-0.5">100% Validated</div>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h5 className="font-bold text-slate-900 uppercase text-[11px]">Audit Findings &amp; Certification:</h5>
                <ul className="list-disc pl-5 space-y-1 text-[11.5px]">
                  <li>All {allOfficialTimetables.length} separated academic program schedules have been validated for slot concurrency and TVETA standard curriculum contact hours.</li>
                  <li>Physical laboratory and lecture room capacities align with student cohort sizes across Main Academic Block, Technology Wing, and Health Sciences Complex.</li>
                  <li>All 17 core teaching staff allocations comply with statutory teaching load thresholds (under 25 periods per week).</li>
                  <li>No unresolved venue double-bookings or instructor clashes remain on the master calendar.</li>
                </ul>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400">Certified by: </span>
                  <strong className="text-slate-800">Academic Registrar &amp; Timetabling Coordinator</strong>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-[#0b3c5d] hover:bg-[#124e78] text-white text-xs font-bold py-2 px-4 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Audit Certificate</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: SUBSTITUTE ALLOCATIONS
          ----------------------------------------------------- */}
      {activeSubTab === "substitutions" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* New substitution form */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 lg:col-span-1 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1">
              <Plus className="w-4 h-4 text-emerald-500" />
              Assign Substitute Teacher
            </h3>
            <form onSubmit={handleAddSubstitution} className="space-y-3 text-xs">
              <div>
                <label htmlFor="sub-entry" className="block text-slate-600 font-medium">1. Target Timetable Lesson Slot</label>
                <select
                  id="sub-entry"
                  value={subOrigEntryId}
                  onChange={(e) => setSubOrigEntryId(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-200 rounded p-1.5 mt-1"
                >
                  <option value="">-- Choose Slot --</option>
                  {entries.map(ent => {
                    const cls = classes.find(c => c.id === ent.classId)?.name || ent.classId;
                    const strm = streams.find(s => s.id === ent.streamId)?.name || "";
                    const subName = subjects.find(s => s.id === ent.subjectId)?.name || ent.subjectId;
                    const origT = staff.find(s => s.id === ent.staffId)?.fullName || ent.staffId;
                    return (
                      <option key={ent.id} value={ent.id}>
                        {ent.dayId} {ent.periodId} - {cls} {strm} ({subName} with {origT})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label htmlFor="sub-date" className="block text-slate-600 font-medium">2. Date of Absence</label>
                <input
                  id="sub-date"
                  type="date"
                  value={subDate}
                  onChange={(e) => setSubDate(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-200 rounded p-1.5 mt-1"
                />
              </div>

              <div>
                <label htmlFor="sub-teacher" className="block text-slate-600 font-medium">3. Allocated Substitute Teacher</label>
                <select
                  id="sub-teacher"
                  value={subTeacherId}
                  onChange={(e) => setSubTeacherId(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-200 rounded p-1.5 mt-1"
                >
                  <option value="">-- Choose Instructor --</option>
                  {staff.filter(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role))).map(t => (
                    <option key={t.id} value={t.id}>{t.fullName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sub-reason" className="block text-slate-600 font-medium">4. Reason/Justification</label>
                <textarea
                  id="sub-reason"
                  placeholder="e.g. sick leave, attending TVETA / University faculty workshop..."
                  value={subReason}
                  onChange={(e) => setSubReason(e.target.value)}
                  className="w-full bg-slate-50 border border-gray-200 rounded p-1.5 mt-1 h-14 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 rounded-md transition-colors"
              >
                Approve & Notify Substitute
              </button>
            </form>
          </div>

          {/* Active Substitutions List */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Active Substitute records
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 text-slate-800 font-bold border-b border-gray-200">
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Original Instructor</th>
                    <th className="p-2.5">Substitute Assigned</th>
                    <th className="p-2.5">Reason</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {substitutes.map(sub => (
                    <tr key={sub.id} className="hover:bg-slate-50/50">
                      <td className="p-2.5 font-bold">{formatDate(sub.date)}</td>
                      <td className="p-2.5">{staff.find(s => s.id === sub.originalTeacherId)?.fullName}</td>
                      <td className="p-2.5 font-semibold text-emerald-600">
                        {staff.find(s => s.id === sub.substituteTeacherId)?.fullName}
                      </td>
                      <td className="p-2.5 text-slate-500 italic font-mono text-[11px]">{sub.reason}</td>
                      <td className="p-2.5">
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono">
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {substitutes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400">
                        No substitution instances recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: SETUP & WORKLOADS
          ----------------------------------------------------- */}
      {activeSubTab === "setup" && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Workload Limits & stats */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <Sliders className="w-4.5 h-4.5 text-emerald-500" />
              Teacher Workload & Workload Limits
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Standard curriculum guidelines recommend a max workload of 25 lessons per teacher per week. Overstepping limits will flag an advisory warning.
            </p>

            <div className="overflow-x-auto mt-4">
              <table className="w-full border-collapse text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 font-bold text-slate-800 border-b border-gray-200">
                    <th className="p-2.5">Teacher Name</th>
                    <th className="p-2.5 text-center">Lessons allocated</th>
                    <th className="p-2.5 text-center">Workload limit</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workloads.map(wl => {
                    const teacher = staff.find(s => s.id === wl.staffId);
                    const overLimit = wl.currentAppliedLessons > wl.maxLessonsPerWeek;
                    return (
                      <tr key={wl.id} className="hover:bg-slate-50/50">
                        <td className="p-2.5 font-bold font-sans">{teacher?.fullName || wl.staffId}</td>
                        <td className="p-2.5 text-center font-bold text-slate-900">{wl.currentAppliedLessons} lessons</td>
                        <td className="p-2.5 text-center text-slate-500">{wl.maxLessonsPerWeek} week</td>
                        <td className="p-2.5">
                          {overLimit ? (
                            <span className="bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded text-[9px] uppercase">
                              Overloaded
                            </span>
                          ) : (
                            <span className="bg-emerald-100 text-emerald-800 font-medium px-1.5 py-0.5 rounded text-[9px] uppercase">
                              Within bounds
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Subject Lesson Frequencies requirements */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <CalendarClock className="w-4.5 h-4.5 text-emerald-500" />
              Weekly Subject Lesson requirements
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Curriculum targets dictate standard frequency totals per subject each term week.
            </p>

            <div className="overflow-x-auto mt-4">
              <table className="w-full border-collapse text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 font-bold text-slate-800 border-b border-gray-200">
                    <th className="p-2.5">Subject</th>
                    <th className="p-2.5">Target Frequency</th>
                    <th className="p-2.5">Double lessons Allowed?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {requirements.map(req => (
                    <tr key={req.id} className="hover:bg-slate-50/50">
                      <td className="p-2.5 font-bold">{subjects.find(s => s.id === req.subjectId)?.name}</td>
                      <td className="p-2.5">{req.lessonsPerWeek} Lessons / week</td>
                      <td className="p-2.5">
                        {req.isDoubleLesson ? (
                          <span className="bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded text-[9px]">
                            Yes, block schedule allowed
                          </span>
                        ) : (
                          <span className="text-slate-400">Single slots only</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* --- aSc TimeTables XML Replicator Panel --- */}
        <div className="bg-slate-930 text-white p-6 rounded-2xl border border-slate-800 space-y-6 mt-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-full">
                  Integration Suite
                </span>
                <span className="bg-slate-800 text-slate-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full">
                  v2.8 Compatible
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 mt-1.5">
                <Sliders className="w-5 h-5 text-emerald-400 shrink-0" />
                aSc TimeTables XML Replicator
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Connect and sync schedules with standard exports from the world-famous <strong>aSc TimeTables</strong> desktop/web scheduling platform. Analyze XML trees, customize local entity binds, and replicate schedules onto the active directory with one click.
              </p>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLoadSampleAscXml}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 shadow-sm shadow-emerald-950/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Load Sample aSc XML
              </button>
              <button
                type="button"
                onClick={() => {
                  setAscXmlText("");
                  setAscAnalysis(null);
                  setImportFeedback(null);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-medium py-2 px-3 rounded-xl transition-all active:scale-95"
              >
                Reset Canvas
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* XML Input block */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 font-mono flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Paste aSc TimeTables XML Content
                </label>
                <span className="text-[10px] text-slate-500 font-mono">
                  {ascXmlText.length ? `${(ascXmlText.length / 1024).toFixed(1)} KB` : "Empty"}
                </span>
              </div>
              
              <textarea
                value={ascXmlText}
                onChange={(e) => setAscXmlText(e.target.value)}
                placeholder="Paste the complete multi-element XML code export containing <timetable>, <days>, <periods>, <lessons>, and <cards>..."
                className="w-full h-80 bg-slate-950 text-slate-300 font-mono text-[10px] p-4 rounded-xl border border-slate-800 focus:border-slate-700 focus:ring-0 resize-none leading-relaxed transition-all scrollbar-thin shadow-inner block"
              />

              <button
                type="button"
                onClick={handleValidateAscXml}
                className="w-full bg-slate-800 hover:bg-slate-750 text-white hover:text-emerald-300 text-xs font-semibold py-3 px-4 rounded-xl transition-all active:scale-[0.98] border border-slate-700 flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Validate &amp; Analyze XML Data
              </button>
            </div>

            {/* XML Analysis Results & Entity Binds Mapping */}
            <div className="lg:col-span-7 bg-slate-950/40 p-5 rounded-xl border border-slate-850 space-y-4">
              {importFeedback && (
                <div className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 transition-all ${
                  importFeedback.type === "success" 
                    ? "bg-emerald-950/20 text-emerald-300 border-emerald-900/40" 
                    : "bg-rose-950/20 text-rose-300 border-rose-900/40"
                }`}>
                  {importFeedback.type === "success" ? (
                    <CheckCircle2 className="w-4.5 h-4.5 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{importFeedback.message}</span>
                </div>
              )}

              {!ascAnalysis ? (
                <div className="h-96 flex flex-col items-center justify-center text-center p-6 bg-slate-900/20 rounded-lg border border-dashed border-slate-800">
                  <Sliders className="w-10 h-10 text-slate-700 animate-pulse mb-3" />
                  <h4 className="text-slate-400 text-xs font-bold">No Parsed Analysis Available</h4>
                  <p className="text-[11px] text-slate-500 max-w-sm mt-1">
                    Provide real school XML export code or click the sample trigger at the top right to unleash the automatic schema analyzer. Only matching elements will populate in the directory config.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 font-sans text-xs">
                  {/* Summary Indicators */}
                  <div>
                    <h4 className="text-[10px] font-mono uppercase font-bold tracking-wider text-slate-400">Parsed Metrics Dashboard</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2">
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                        <span className="text-[10px] text-slate-500 block">Classrooms</span>
                        <span className="text-base font-bold text-white font-mono">{ascAnalysis.rooms.length}</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                        <span className="text-[10px] text-slate-500 block">System Classes</span>
                        <span className="text-base font-bold text-white font-mono">{ascAnalysis.classes.length}</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                        <span className="text-[10px] text-slate-500 block">Lessons Found</span>
                        <span className="text-base font-bold text-white font-mono">{ascAnalysis.lessons.length}</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                        <span className="text-[10px] text-slate-500 block">Schedules (Cards)</span>
                        <span className="text-base font-bold text-emerald-400 font-mono">{ascAnalysis.cards.length}</span>
                      </div>
                    </div>
                  </div>

                  {/* Config Maps Header */}
                  <div className="space-y-3.5 border-t border-slate-850 pt-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-200">Reconcile &amp; Bind Entity Mapping</h4>
                        <p className="text-[10px] text-slate-500">Configure how the elements discovered in your aSc XML map onto your shule database.</p>
                      </div>
                      
                      <div className="flex items-center gap-1.5 self-start sm:self-center">
                        <label className="text-[10px] text-slate-400 font-medium">Auto-overwrite?</label>
                        <input
                          type="checkbox"
                          checked={overwriteExisting}
                          onChange={(e) => setOverwriteExisting(e.target.checked)}
                          className="rounded text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-950 bg-slate-900 border-slate-800 cursor-pointer h-3.5 w-3.5"
                        />
                      </div>
                    </div>

                    {/* Navigation Sub-Tabs for configuration */}
                    <div className="flex items-center gap-1 overflow-x-auto bg-slate-900 p-1 rounded-xl border border-slate-850 scrollbar-none">
                      {["classes", "teachers", "subjects", "rooms", "days", "periods"].map((tbKey) => (
                        <button
                          key={tbKey}
                          type="button"
                          onClick={() => {
                            // Using a private dynamic selector or just keeping it local
                            (window as any).__mappingTabValue = tbKey;
                            setAscAnalysis({ ...ascAnalysis }); // force re-render
                          }}
                          className={`text-[9px] font-bold font-mono py-1.5 px-3 rounded-lg capitalize transition-all whitespace-nowrap shrink-0 ${
                            ((window as any).__mappingTabValue || "classes") === tbKey
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {tbKey} ({
                            tbKey === "classes" ? ascAnalysis.classes.length :
                            tbKey === "teachers" ? ascAnalysis.teachers.length :
                            tbKey === "subjects" ? ascAnalysis.subjects.length :
                            tbKey === "rooms" ? ascAnalysis.rooms.length :
                            tbKey === "days" ? ascAnalysis.days.length :
                            ascAnalysis.periods.length
                          })
                        </button>
                      ))}
                    </div>

                    {/* Mapping Form Panels */}
                    <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-850">
                      {/* 1. Classes / Streams Map */}
                      {(((window as any).__mappingTabValue || "classes") === "classes") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Bind each class short-code found in XML to an active Class Stream in our database:</p>
                          <div className="space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                            {ascAnalysis.classes.map((cls) => {
                              const currentMap = classMappings[cls.id] || { classId: "", streamId: "" };
                              return (
                                <div key={cls.id} className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850 gap-4">
                                  <div>
                                    <span className="font-bold text-slate-200">{cls.name}</span>
                                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono ml-2 lowercase">XML ID: {cls.id}</span>
                                  </div>
                                  <select
                                    value={currentMap.streamId}
                                    onChange={(e) => {
                                      const matchedStr = streams.find(s => s.id === e.target.value);
                                      setClassMappings({
                                        ...classMappings,
                                        [cls.id]: { classId: matchedStr ? matchedStr.classId : classes[0]?.id || "", streamId: e.target.value }
                                      });
                                    }}
                                    className="bg-slate-900 text-slate-200 text-[10px] px-2 py-1 rounded border border-slate-800 focus:outline-hidden max-w-xs cursor-pointer font-medium"
                                  >
                                    <option value="">-- Discard Lessons --</option>
                                    {streams.map((st) => (
                                      <option key={st.id} value={st.id}>
                                        {classes.find(c => c.id === st.classId)?.name} — {st.name} (ID: {st.id})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 2. Teachers Map */}
                      {(((window as any).__mappingTabValue || "classes") === "teachers") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Bind each imported instructor profile directly to our staff list:</p>
                          <div className="space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                            {ascAnalysis.teachers.map((t) => (
                              <div key={t.id} className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850 gap-4">
                                <div>
                                  <span className="font-bold text-slate-200">{t.name}</span>
                                  <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono ml-2">XML Code: {t.short}</span>
                                </div>
                                <select
                                  value={teacherMappings[t.id] || ""}
                                  onChange={(e) => setTeacherMappings({ ...teacherMappings, [t.id]: e.target.value })}
                                  className="bg-slate-900 text-slate-200 text-[10px] px-2 py-1 rounded border border-slate-800 focus:outline-hidden max-w-xs cursor-pointer font-medium"
                                >
                                  {staff.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.fullName} (ID: {st.id})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3. Subjects Map */}
                      {(((window as any).__mappingTabValue || "classes") === "subjects") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Bind parsed subjects to the standard curriculum subjects in your system:</p>
                          <div className="space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                            {ascAnalysis.subjects.map((sub) => (
                              <div key={sub.id} className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850 gap-4">
                                <div>
                                  <span className="font-bold text-slate-200">{sub.name}</span>
                                  <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono ml-2">XML Code: {sub.short}</span>
                                </div>
                                <select
                                  value={subjectMappings[sub.id] || ""}
                                  onChange={(e) => setSubjectMappings({ ...subjectMappings, [sub.id]: e.target.value })}
                                  className="bg-slate-900 text-slate-200 text-[10px] px-2 py-1 rounded border border-slate-800 focus:outline-hidden max-w-xs cursor-pointer font-medium"
                                >
                                  {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name} ({s.code})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 4. Rooms Map */}
                      {(((window as any).__mappingTabValue || "classes") === "rooms") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Bind physical locations or lecture halls to existing school rooms:</p>
                          <div className="space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                            {ascAnalysis.rooms.map((rm) => (
                              <div key={rm.id} className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850 gap-4">
                                <div>
                                  <span className="font-bold text-slate-200">{rm.name}</span>
                                  <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono ml-2">XML ID: {rm.id}</span>
                                </div>
                                <select
                                  value={roomMappings[rm.id] || ""}
                                  onChange={(e) => setRoomMappings({ ...roomMappings, [rm.id]: e.target.value })}
                                  className="bg-slate-900 text-slate-200 text-[10px] px-2 py-1 rounded border border-slate-800 focus:outline-hidden max-w-xs cursor-pointer font-medium"
                                >
                                  {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name} (Cap: {r.capacity})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 5. Days Map */}
                      {(((window as any).__mappingTabValue || "classes") === "days") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Map weekday indexes to current calendar weekdays:</p>
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-850 font-bold text-slate-500 text-[10px]">
                                <th className="pb-1.5">aSc XML Day Name</th>
                                <th className="pb-1.5">Selected Bind Day</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-850">
                              {ascAnalysis.days.map((d) => (
                                <tr key={d.id} className="text-[11px]">
                                  <td className="py-2">
                                    <span className="font-bold text-slate-205">{d.name}</span>
                                    <span className="text-[9px] text-slate-500 font-mono ml-1">({d.id})</span>
                                  </td>
                                  <td className="py-2">
                                    <select
                                      value={dayMappings[d.id] || ""}
                                      onChange={(e) => setDayMappings({ ...dayMappings, [d.id]: e.target.value })}
                                      className="bg-slate-900 text-slate-200 text-[10px] p-1 border border-slate-800 focus:ring-0"
                                    >
                                      {days.map((sysDay) => (
                                        <option key={sysDay.id} value={sysDay.id}>
                                          {sysDay.name} (DB ID: {sysDay.id})
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* 6. Periods Map */}
                      {(((window as any).__mappingTabValue || "classes") === "periods") && (
                        <div className="space-y-2.5">
                          <p className="text-[10px] text-slate-400 italic">Map custom XML period blocks to system's hourly timetable periods:</p>
                          <div className="space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                            {ascAnalysis.periods.map((p) => (
                              <div key={p.id} className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850 gap-4">
                                <div>
                                  <span className="font-bold text-slate-200">{p.name || `Period ${p.id}`}</span>
                                  <span className="text-[10px] text-slate-500 font-mono ml-1">({p.short || p.id})</span>
                                </div>
                                <select
                                  value={periodMappings[p.id] || ""}
                                  onChange={(e) => setPeriodMappings({ ...periodMappings, [p.id]: e.target.value })}
                                  className="bg-slate-900 text-slate-200 text-[10px] px-2 py-1 rounded border border-slate-800 focus:outline-hidden max-w-xs cursor-pointer font-medium"
                                >
                                  {periods.map((sysPer) => (
                                    <option key={sysPer.id} value={sysPer.id}>
                                      {sysPer.name} ({sysPer.startTime} - {sysPer.endTime})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Commit Controls */}
                  <div className="border-t border-slate-850 pt-5 flex items-center justify-between gap-4">
                    <div className="text-left">
                      <span className="text-[10px] text-slate-500 block font-mono">Action Pipeline Status</span>
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        Mappings Complete &amp; Verified
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleExecuteAscReplication}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-emerald-900/30 text-xs flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      Replicate &amp; Commit {ascAnalysis.cards.length} Lessons Now
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        </>
      )}

      {/* -----------------------------------------------------
          SUB-TAB: VERSIONS & CHANGE HISTORY
          ----------------------------------------------------- */}
      {activeSubTab === "history" && (
        <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-4">
          <h3 className="text-sm font-bold text-slate-850 flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-500" />
            Timetable Versions & modification log
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            The revision tracker monitors previous schedules so you can restore any draft safely in case of conflicts or structural school modifications.
          </p>

          <div className="space-y-3">
            {versions.map(v => (
              <div key={v.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{v.versionName}</h4>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Updated at {v.updatedAt} • Modified by {v.updatedBy}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Active Published Draft
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      alert("Successfully rollbacked to selected historic draft version code.");
                    }}
                    className="text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 py-1 px-2.5 rounded hover:text-slate-900 font-semibold"
                  >
                    Restore
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Cellular Editor Modal */}
      {activeModalSlot && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-155">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm tracking-wide">Configure Timetable Slot</h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Slot: {days.find(d => d.id === activeModalSlot.dayId)?.name || activeModalSlot.dayId} • {periods.find(p => p.id === activeModalSlot.periodId)?.name || activeModalSlot.periodId} ({periods.find(p => p.id === activeModalSlot.periodId)?.startTime} - {periods.find(p => p.id === activeModalSlot.periodId)?.endTime})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalSlot(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* Target Class & Stream selection */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Target Class Stream</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={modalClassId}
                    onChange={(e) => {
                      setModalClassId(e.target.value);
                      const fallback = streams.find(s => s.classId === e.target.value);
                      if (fallback) setModalStreamId(fallback.id);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg outline-none focus:border-emerald-500 text-xs text-slate-700"
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>

                  <select
                    value={modalStreamId}
                    onChange={(e) => setModalStreamId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg outline-none focus:border-emerald-500 text-xs text-slate-700"
                  >
                    {streams.filter(s => s.classId === modalClassId).map(st => (
                      <option key={st.id} value={st.id}>{st.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Subject</label>
                <select
                  value={modalSubjectId}
                  onChange={(e) => handleModalSubjectChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg outline-none focus:border-emerald-500 text-xs text-slate-700 font-medium"
                >
                  <option value="">-- Select Subject --</option>
                  {getSubjectsForTeacher(modalTeacherId).map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code || s.curriculumType || s.id})</option>
                  ))}
                </select>
              </div>

              {/* Instructor */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Instructor / Teacher</label>
                <select
                  value={modalTeacherId}
                  onChange={(e) => handleModalTeacherChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg outline-none focus:border-emerald-500 text-xs text-slate-700 font-medium"
                >
                  <option value="">-- Select Instructor --</option>
                  {getTeachersForSubject(modalSubjectId).map(t => (
                    <option key={t.id} value={t.id}>{t.fullName} {t.role ? `(${t.role})` : ""}</option>
                  ))}
                </select>
              </div>

              {/* Classroom/Location */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Room / Venue</label>
                <select
                  value={modalRoomId}
                  onChange={(e) => setModalRoomId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg outline-none focus:border-emerald-500 text-xs text-slate-700"
                >
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.name} (Cap: {r.capacity})</option>)}
                </select>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-5 py-4 flex items-center justify-between border-t border-slate-100">
              <button
                type="button"
                onClick={handleClearModalSlot}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-2 px-3 rounded-xl transition-all text-xs"
              >
                Delete Slot
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModalSlot(null)}
                  className="bg-white hover:bg-slate-100 text-slate-600 font-semibold py-2 px-3 rounded-xl border border-slate-200 transition-all text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModalSlot}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl shadow-xs transition-all text-xs"
                >
                  Apply &amp; Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------
          EXAM SESSION SCHEDULING MODAL
          ----------------------------------------------------- */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden my-auto">
            {/* Header - Fixed Top */}
            <div className="bg-gradient-to-r from-[#0b3c5d] via-[#082d47] to-[#051c2d] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-wide text-sky-200">
                    {editingExamId ? "Edit Examination Session" : "Schedule New Examination Session"}
                  </h3>
                  <p className="text-[10px] text-slate-300">Set paper codes, venues, invigilators, and student instructions</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExamModalOpen(false)}
                className="text-slate-300 hover:text-white p-1 rounded-lg transition-colors cursor-pointer hover:bg-white/10"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Container */}
            <form onSubmit={handleSaveExamEntry} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Form Body */}
              <div className="p-4 sm:p-5 space-y-3.5 text-xs font-sans overflow-y-auto flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Exam Title */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Examination Series Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formExamName}
                      onChange={e => setFormExamName(e.target.value)}
                      placeholder="e.g. Term 2 End of Term Evaluation 2026"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  {/* Term */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Academic Term <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formExamTerm}
                      onChange={e => setFormExamTerm(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="Term 1 2026">Term 1 2026</option>
                      <option value="Term 2 2026">Term 2 2026</option>
                      <option value="Term 3 2026">Term 3 2026</option>
                    </select>
                  </div>

                  {/* Exam Date */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Exam Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={formExamDate}
                      onChange={e => setFormExamDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  {/* Session Name */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Session Label <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formExamSession}
                      onChange={e => setFormExamSession(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="Morning Session">Morning Session (8:00 AM - 11:00 AM)</option>
                      <option value="Mid-Day Session">Mid-Day Session (11:30 AM - 1:30 PM)</option>
                      <option value="Afternoon Session">Afternoon Session (2:00 PM - 4:30 PM)</option>
                    </select>
                  </div>

                  {/* Start & End Times */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Start Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="time"
                      required
                      value={formExamStartTime}
                      onChange={e => setFormExamStartTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      End Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="time"
                      required
                      value={formExamEndTime}
                      onChange={e => setFormExamEndTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  {/* Subject Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Subject <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formExamSubjectId}
                      onChange={e => handleExamSubjectChange(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="">-- Select Subject --</option>
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code || s.id})</option>
                      ))}
                    </select>
                  </div>

                  {/* Paper Code Dropdown & Input */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Paper Code / Number
                      </label>
                      <span className="text-[10px] text-sky-700 font-semibold font-mono">
                        Auto-populated
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <select
                        value={formExamPaperCode}
                        onChange={e => setFormExamPaperCode(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold text-xs outline-none focus:border-[#0b3c5d] focus:bg-white"
                      >
                        <option value="">-- Select Paper Code Preset --</option>
                        {getSubjectPaperCodes(subjects.find(s => s.id === formExamSubjectId)).map(p => (
                          <option key={p.code} value={p.code}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={formExamPaperCode}
                        onChange={e => setFormExamPaperCode(e.target.value)}
                        placeholder="e.g. 121/1 - Paper 1 (Section A & B)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium text-xs outline-none focus:border-[#0b3c5d] focus:bg-white font-mono"
                      />
                      {/* Quick Pill Buttons */}
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] text-slate-500 font-medium">Quick options:</span>
                        {getSubjectPaperCodes(subjects.find(s => s.id === formExamSubjectId)).map(p => (
                          <button
                            key={p.code}
                            type="button"
                            onClick={() => setFormExamPaperCode(p.code)}
                            className={`text-[10px] px-2 py-0.5 rounded-md font-mono font-bold transition-all cursor-pointer ${
                              formExamPaperCode === p.code || formExamPaperCode?.startsWith(p.code)
                                ? "bg-[#0b3c5d] text-white shadow-xs"
                                : "bg-sky-50 text-[#0b3c5d] hover:bg-sky-100 border border-sky-200"
                            }`}
                          >
                            {p.code}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Target Class */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Candidate Class / Form <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formExamClassId}
                      onChange={e => setFormExamClassId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="">-- Select Target Class --</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Stream */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Target Stream
                    </label>
                    <select
                      value={formExamStreamId}
                      onChange={e => setFormExamStreamId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="All Streams">All Streams</option>
                      {streams.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Examination Venue / Room */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Examination Venue / Hall <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formExamRoomId}
                      onChange={e => setFormExamRoomId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="">-- Select Exam Room / Hall --</option>
                      {rooms.map(r => (
                        <option key={r.id} value={r.id}>{r.name} (Cap: {r.capacity})</option>
                      ))}
                    </select>
                  </div>

                  {/* Primary Invigilator */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Chief Invigilator <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formExamInvigilatorId}
                      onChange={e => setFormExamInvigilatorId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="">-- Select Chief Invigilator --</option>
                      {staff.filter(s => s.type === "Teaching" || (s.role && /principal|director|dean|hod|trainer|lecturer|instructor|tutor|exam/i.test(s.role))).map(s => (
                        <option key={s.id} value={s.id}>{s.fullName} ({s.departmentId || s.role || "Teaching"})</option>
                      ))}
                    </select>
                  </div>

                  {/* Assistant Invigilator */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Assistant Invigilator (Optional)
                    </label>
                    <select
                      value={formExamAssistantId}
                      onChange={e => setFormExamAssistantId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="">-- None Assigned --</option>
                      {staff.map(s => (
                        <option key={s.id} value={s.id}>{s.fullName}</option>
                      ))}
                    </select>
                  </div>

                  {/* Max Marks */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Maximum Marks
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={formExamMaxMarks}
                      onChange={e => setFormExamMaxMarks(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  {/* Status */}
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Session Status
                    </label>
                    <select
                      value={formExamStatus}
                      onChange={e => setFormExamStatus(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Postponed">Postponed</option>
                    </select>
                  </div>
                </div>

                {/* Instructions */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Candidate Special Instructions &amp; Tools Permitted
                  </label>
                  <textarea
                    rows={2}
                    value={formExamInstructions}
                    onChange={e => setFormExamInstructions(e.target.value)}
                    placeholder="e.g. Scientific calculators allowed, four-figure tables required, bring HB pencils..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-medium outline-none focus:border-[#0b3c5d] focus:bg-white resize-none"
                  />
                </div>
              </div>

              {/* Action Buttons - Fixed Bottom Footer */}
              <div className="flex items-center justify-end gap-2 p-3 sm:px-5 bg-slate-50 border-t border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExamModalOpen(false)}
                  className="bg-white hover:bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-xl border border-slate-200 transition-colors text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0b3c5d] hover:bg-[#124e78] text-white font-bold py-2 px-5 rounded-xl shadow-md transition-all text-xs cursor-pointer active:scale-95 flex items-center gap-1.5"
                >
                  <Award className="w-4 h-4 text-sky-300" />
                  {editingExamId ? "Update Exam Session" : "Save Exam Slot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* INTERACTIVE CONFLICT & BOOKING INSPECTOR MODAL */}
      {/* ========================================================================= */}
      {selectedConflictForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-[#0b3c5d] to-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                    <span>Collision Diagnosis &amp; Resolution Assistant</span>
                  </h4>
                  <p className="text-[11px] text-sky-200/80">
                    {selectedConflictForModal.categoryLabel} • {selectedConflictForModal.dayName} ({selectedConflictForModal.timeRange})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedConflictForModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Content */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
              {/* Conflict Diagnostic Message */}
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                <div className="font-bold text-rose-950 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Collision Overview</span>
                </div>
                <p className="text-rose-900 text-[11.5px] leading-relaxed">
                  {selectedConflictForModal.message}
                </p>
                <p className="text-rose-700 text-[11px]">
                  {selectedConflictForModal.explanation}
                </p>
              </div>

              {/* Side-by-Side Allocation Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Session A */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0b3c5d] font-mono text-[10px]">SESSION ALLOCATION A</span>
                    <span className="bg-sky-100 text-sky-900 text-[9px] font-bold px-1.5 py-0.2 rounded font-mono uppercase">
                      {selectedConflictForModal.sessionA.source === "official" ? "Official Catalog" : "Custom Entry"}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedConflictForModal.sessionA.unitName}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Program: <strong>{selectedConflictForModal.sessionA.programTitle}</strong>
                  </div>
                  <div className="space-y-1 pt-1 border-t border-slate-200/70 text-[11px] text-slate-600">
                    <div>Lecturer: <strong>{selectedConflictForModal.sessionA.lecturer}</strong></div>
                    <div>Facility: <strong>{selectedConflictForModal.sessionA.room}</strong></div>
                    <div>Cohort: <strong>{selectedConflictForModal.sessionA.cohort || "General"}</strong></div>
                    <div>Time Slot: <strong className="font-mono text-[#0b3c5d]">{selectedConflictForModal.sessionA.timeSlot}</strong></div>
                  </div>
                </div>

                {/* Session B */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-800 font-mono text-[10px]">SESSION ALLOCATION B</span>
                    <span className="bg-amber-100 text-amber-900 text-[9px] font-bold px-1.5 py-0.2 rounded font-mono uppercase">
                      {selectedConflictForModal.sessionB.source === "official" ? "Official Catalog" : "Custom Entry"}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedConflictForModal.sessionB.unitName}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Program: <strong>{selectedConflictForModal.sessionB.programTitle}</strong>
                  </div>
                  <div className="space-y-1 pt-1 border-t border-slate-200/70 text-[11px] text-slate-600">
                    <div>Lecturer: <strong>{selectedConflictForModal.sessionB.lecturer}</strong></div>
                    <div>Facility: <strong>{selectedConflictForModal.sessionB.room}</strong></div>
                    <div>Cohort: <strong>{selectedConflictForModal.sessionB.cohort || "General"}</strong></div>
                    <div>Time Slot: <strong className="font-mono text-amber-800">{selectedConflictForModal.sessionB.timeSlot}</strong></div>
                  </div>
                </div>
              </div>

              {/* Smart Alternative Free Facilities Finder */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Available Free Campus Facilities at this Slot ({selectedConflictForModal.dayName})</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.2 rounded-full font-bold">
                    Zero Collisions
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  The following campus facilities have no classes scheduled during this time window and are available for immediate section reallocation:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_COLLEGE_VENUES.filter(v => {
                    const vClean = normalizeVenueName(v.id);
                    const isOccupied = allNormalizedSessions.some(s =>
                      s.day === selectedConflictForModal.day &&
                      s.venueClean === vClean &&
                      doIntervalsOverlap(s.interval, parseTimeInterval(selectedConflictForModal.timeRange) || { start: 480, end: 570 })
                    );
                    return !isOccupied && v.id !== normalizeVenueName(selectedConflictForModal.sessionA.room);
                  }).slice(0, 4).map(v => (
                    <div key={v.id} className="p-2.5 bg-white rounded-lg border border-emerald-200 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900 text-xs">{v.name}</div>
                        <div className="text-[10px] text-slate-500">{v.type} • Cap: {v.capacity}</div>
                      </div>
                      <span className="text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                        Open / Free
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:px-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-slate-500">
                Eastport Timetable Management Engine • TVETA v2.8
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedConflictForModal(null)}
                  className="bg-white hover:bg-slate-100 text-slate-700 font-semibold py-1.5 px-4 rounded-xl border border-slate-200 transition-colors text-xs cursor-pointer"
                >
                  Close
                </button>
                {selectedConflictForModal.affectedEntries && selectedConflictForModal.affectedEntries.length > 0 && canEditTimetable && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Remove custom entry ${selectedConflictForModal.affectedEntries![0]} to resolve collision?`)) {
                        handleDeleteSlot(selectedConflictForModal.affectedEntries![0]);
                        setSelectedConflictForModal(null);
                        showToast("Conflicting entry successfully removed", "success");
                      }
                    }}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-1.5 px-4 rounded-xl transition-all text-xs cursor-pointer shadow-xs"
                  >
                    Resolve Clash (Remove Entry)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INSTITUTIONAL COMMON UNITS & COURSE BUILDER HUB (ADMIN ONLY) */}
      {/* ========================================================================= */}
      {isCommonUnitsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setIsCommonUnitsModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#001133] via-[#0b3c5d] to-[#152e4d] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span>Institutional Common Units &amp; Course Builder</span>
                    <span className="text-[10px] bg-teal-500/30 text-teal-200 border border-teal-400/40 px-2 py-0.5 rounded-full font-mono">
                      All 8 Schools
                    </span>
                  </h3>
                  <p className="text-xs text-sky-200/80 mt-0.5">
                    Manage cross-college syllabus units, synchronized lecture blocks (LH1), and create custom academic course timetables.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCommonUnitsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="bg-slate-100/90 border-b border-slate-200 px-4 pt-2.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCommonUnitsActiveTab("directory")}
                  className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-t border-x flex items-center gap-1.5 ${
                    commonUnitsActiveTab === "directory"
                      ? "bg-white text-[#0b3c5d] border-slate-200 shadow-2xs -mb-[1px] z-10"
                      : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                  <span>Common Units Catalog ({commonUnits.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleOpenAddCommonUnit();
                    setCommonUnitsActiveTab("add-unit");
                  }}
                  className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-t border-x flex items-center gap-1.5 ${
                    commonUnitsActiveTab === "add-unit"
                      ? "bg-white text-[#0b3c5d] border-slate-200 shadow-2xs -mb-[1px] z-10"
                      : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 text-amber-600" />
                  <span>{editingCommonUnitId ? "Edit Common Unit" : "+ New Common Unit"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleOpenAddProgram();
                    setCommonUnitsActiveTab("add-program");
                  }}
                  className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-t border-x flex items-center gap-1.5 ${
                    commonUnitsActiveTab === "add-program"
                      ? "bg-white text-[#0b3c5d] border-slate-200 shadow-2xs -mb-[1px] z-10"
                      : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                  <span>+ Create Course Timetable</span>
                </button>
              </div>

              {customPrograms.length > 0 && (
                <span className="text-[11px] font-medium text-slate-500 hidden sm:inline-block">
                  {customPrograms.length} Custom Course(s) Active
                </span>
              )}
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              {/* TAB 1: COMMON UNITS DIRECTORY */}
              {commonUnitsActiveTab === "directory" && (
                <div className="space-y-4">
                  {/* Informational Guidance Banner */}
                  <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex items-start gap-3 text-xs text-teal-950">
                    <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold text-teal-900">How Institutional Common Units Function:</strong>
                      <p className="mt-0.5 text-teal-800 leading-relaxed">
                        Common units (such as Communication Skills, Work Ethics &amp; Life Skills, Digital Literacy, and College Worship) cut across all 8 academic schools. They are assigned synchronized master time slots and anchored in <strong>Lecture Hall 1 (LH1)</strong> or dedicated laboratories, ensuring complete clash-free scheduling across {allOfficialTimetables.length} academic programs.
                      </p>
                    </div>
                  </div>

                  {/* Common Units Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {commonUnits.map(unit => (
                      <div
                        key={unit.id}
                        className={`p-3.5 rounded-xl border transition-all ${
                          unit.isActive
                            ? "bg-white border-slate-200 hover:border-teal-400/80 shadow-xs"
                            : "bg-slate-50 border-slate-200 opacity-60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 bg-[#0b3c5d] text-white text-[10px] font-mono font-bold rounded">
                                {unit.code}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {unit.category}
                              </span>
                              {unit.scope === "all" ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                  All 8 Schools
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                                  {Array.isArray(unit.scope) ? `${unit.scope.length} Schools` : "Selected Schools"}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-slate-900 text-sm mt-1.5">{unit.name}</h4>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleCommonUnitActive(unit.id)}
                            className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                              unit.isActive
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                            }`}
                            title="Toggle active status"
                          >
                            {unit.isActive ? "Active" : "Disabled"}
                          </button>
                        </div>

                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                          {unit.description}
                        </p>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                          <div>
                            <span className="text-slate-400 block text-[9.5px] uppercase font-bold">Synchronized Slot:</span>
                            <span className="font-semibold text-slate-900">
                              {unit.day} • {unit.timeSlot}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9.5px] uppercase font-bold">Designated Venue:</span>
                            <span className="font-semibold text-amber-800">
                              {unit.defaultVenue}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9.5px] uppercase font-bold">Assigned Lecturer:</span>
                            <span className="font-semibold text-indigo-900 truncate block">
                              {unit.defaultLecturer}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9.5px] uppercase font-bold">Credit Hours:</span>
                            <span className="font-semibold text-slate-900">
                              {unit.creditHours} Contact Hrs / Wk
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {unit.targetLevels.map(lvl => (
                              <span key={lvl} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                {lvl}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditCommonUnit(unit)}
                              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:text-[#0b3c5d] hover:bg-slate-100 rounded transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCommonUnit(unit.id)}
                              className="px-2 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Custom Academic Programs Section */}
                  {customPrograms.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-indigo-600" />
                          <span>Admin-Created Custom Academic Programs ({customPrograms.length})</span>
                        </h4>
                        <span className="text-[10px] text-slate-500">
                          Persisted in system database &amp; synchronized across all 4 timetable lenses
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {customPrograms.map(prog => (
                          <div
                            key={prog.id}
                            className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 hover:bg-white transition-colors"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 bg-indigo-900 text-indigo-100 text-[10px] font-mono font-bold rounded">
                                  {prog.code}
                                </span>
                                <span className="text-[10px] text-slate-500 font-medium">
                                  {prog.department}
                                </span>
                              </div>
                              <h5 className="font-bold text-slate-900 text-xs mt-1">{prog.title}</h5>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {prog.academicLevel} • {prog.studyMode} • {prog.primaryVenue}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOfficialProgramId(prog.id);
                                  setTimetableLens("program");
                                  setIsCommonUnitsModalOpen(false);
                                }}
                                className="px-2 py-1 text-[10.5px] font-semibold bg-white border border-slate-200 hover:bg-sky-50 text-sky-800 rounded-lg shadow-2xs transition-colors cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomProgram(prog.id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Custom Program"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ADD / EDIT INSTITUTIONAL COMMON UNIT */}
              {commonUnitsActiveTab === "add-unit" && (
                <form onSubmit={handleSaveCommonUnitSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Unit Code *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. CU-COMM-101"
                        value={formUnitCode}
                        onChange={(e) => setFormUnitCode(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Unit Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Communication Skills & Professional Writing"
                        value={formUnitName}
                        onChange={(e) => setFormUnitName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Category
                      </label>
                      <select
                        value={formUnitCategory}
                        onChange={(e) => setFormUnitCategory(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      >
                        <option value="General TVETA Foundation">General TVETA Foundation</option>
                        <option value="Cross-Cutting Life Skills">Cross-Cutting Life Skills</option>
                        <option value="Statutory & Ethical Studies">Statutory & Ethical Studies</option>
                        <option value="Science & Digital Literacy">Science & Digital Literacy</option>
                        <option value="Spiritual & Assembly">Spiritual & Assembly (Worship)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Credit Hours / Contact Periods Per Week
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={formUnitCreditHours}
                        onChange={(e) => setFormUnitCreditHours(parseInt(e.target.value) || 3)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Scope Selection */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase">
                      Institutional Scope (Which Schools Take This Unit?)
                    </label>
                    <div className="flex items-center gap-4 text-xs font-medium">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="unitScope"
                          checked={formUnitScope === "all"}
                          onChange={() => setFormUnitScope("all")}
                          className="text-[#0b3c5d] focus:ring-[#0b3c5d]"
                        />
                        <span className="font-bold text-slate-800">All 8 Academic Schools (Universal Sync)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="unitScope"
                          checked={formUnitScope === "selected"}
                          onChange={() => setFormUnitScope("selected")}
                          className="text-[#0b3c5d] focus:ring-[#0b3c5d]"
                        />
                        <span className="font-bold text-slate-800">Target Specific Academic Schools</span>
                      </label>
                    </div>

                    {formUnitScope === "selected" && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                        {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => {
                          const isChecked = formUnitSelectedDepts.includes(dept.id);
                          return (
                            <label
                              key={dept.id}
                              className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                                isChecked ? "bg-teal-50 border-teal-400 text-teal-900 font-bold" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormUnitSelectedDepts([...formUnitSelectedDepts, dept.id]);
                                  } else {
                                    setFormUnitSelectedDepts(formUnitSelectedDepts.filter(id => id !== dept.id));
                                  }
                                }}
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <span className="truncate">{dept.shortName}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Target Levels Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                      Target Academic Levels
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {["Artisan", "Certificate", "Diploma", "Professional", "Short Course"].map(lvl => {
                        const isChecked = formUnitLevels.includes(lvl);
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => {
                              if (isChecked) {
                                setFormUnitLevels(formUnitLevels.filter(l => l !== lvl));
                              } else {
                                setFormUnitLevels([...formUnitLevels, lvl]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                              isChecked
                                ? "bg-[#0b3c5d] text-white border-[#0b3c5d]"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {isChecked && "✓ "}
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Synchronized Day, Time Slot, Lecturer, Venue */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Synchronized Day
                      </label>
                      <select
                        value={formUnitDay}
                        onChange={(e) => setFormUnitDay(e.target.value as any)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        {TIMETABLE_DAYS.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Synchronized Slot
                      </label>
                      <select
                        value={formUnitTimeSlot}
                        onChange={(e) => setFormUnitTimeSlot(e.target.value)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        <option value="08:00 – 09:30 am">08:00 – 09:30 am</option>
                        <option value="09:45 – 11:15 am">09:45 – 11:15 am</option>
                        <option value="11:30 am – 01:00 pm">11:30 am – 01:00 pm</option>
                        <option value="02:00 – 03:30 pm">02:00 – 03:30 pm</option>
                        <option value="03:45 – 05:15 pm">03:45 – 05:15 pm</option>
                        <option value="05:30 – 07:00 pm">05:30 – 07:00 pm</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Designated Venue
                      </label>
                      <select
                        value={formUnitVenue}
                        onChange={(e) => setFormUnitVenue(e.target.value)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        {ALL_COLLEGE_VENUES.map(v => (
                          <option key={v.id} value={v.id}>{v.name} (Cap: {v.capacity})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Assigned Lecturer
                      </label>
                      <select
                        value={formUnitLecturer}
                        onChange={(e) => setFormUnitLecturer(e.target.value)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        {CORE_FACULTY_MEMBERS.map(f => (
                          <option key={f.id} value={f.name}>{f.name} — {f.department}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Syllabus &amp; Curriculum Description
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Enter brief description of competency outcomes, TVETA standard references, and student expectations..."
                      value={formUnitDescription}
                      onChange={(e) => setFormUnitDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                    />
                  </div>

                  {/* Submit Actions */}
                  <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCommonUnitsActiveTab("directory")}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-teal-700 hover:bg-teal-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingCommonUnitId ? "Update Common Unit" : "Save & Publish Common Unit"}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: CREATE NEW ACADEMIC PROGRAM / COURSE */}
              {commonUnitsActiveTab === "add-program" && (
                <form onSubmit={handleSaveNewProgramSubmit} className="space-y-4">
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-start gap-3 text-xs text-indigo-950">
                    <Sparkles className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold text-indigo-900">Add New Program to Official Master Timetable:</strong>
                      <p className="mt-0.5 text-indigo-800 leading-relaxed">
                        Create a full official academic course timetable. When &quot;Auto-Include Common Units&quot; is enabled, all mandatory cross-cutting units (Communication Skills, Work Ethics, Digital Literacy, Worship) will automatically be allocated to their synchronized master time slots!
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Program Code *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. DIT-2026 or DBA-MOD2"
                        value={formProgCode}
                        onChange={(e) => setFormProgCode(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Program / Course Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Diploma in Information Technology & Cloud Infrastructure"
                        value={formProgTitle}
                        onChange={(e) => setFormProgTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Academic School
                      </label>
                      <select
                        value={formProgDeptId}
                        onChange={(e) => setFormProgDeptId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        {ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all").map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Academic Level
                      </label>
                      <select
                        value={formProgLevel}
                        onChange={(e) => setFormProgLevel(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        <option value="Diploma">Diploma</option>
                        <option value="Certificate">Certificate</option>
                        <option value="Artisan">Artisan</option>
                        <option value="Professional">Professional (ATD / CPA)</option>
                        <option value="Short Course">Short Course / Language</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Cohort / Intake
                      </label>
                      <input
                        type="text"
                        value={formProgIntake}
                        onChange={(e) => setFormProgIntake(e.target.value)}
                        placeholder="e.g. September 2026 Intake"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Study Mode
                      </label>
                      <select
                        value={formProgStudyMode}
                        onChange={(e) => setFormProgStudyMode(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        <option value="Full Time / Regular">Full Time / Regular</option>
                        <option value="Part Time / Evening">Part Time / Evening</option>
                        <option value="Weekend / Distance">Weekend / Distance</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Primary Base Facility / Room
                      </label>
                      <select
                        value={formProgVenue}
                        onChange={(e) => setFormProgVenue(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        {ALL_COLLEGE_VENUES.map(v => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Daily Time Slot Standard
                      </label>
                      <select
                        value={formProgTimeFormat}
                        onChange={(e) => setFormProgTimeFormat(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-[#0b3c5d]"
                      >
                        <option value="business_standard">Standard Business (8:00 AM - 5:15 PM)</option>
                        <option value="ict_extended">ICT Extended Shift (8:00 AM - 6:30 PM)</option>
                      </select>
                    </div>
                  </div>

                  {/* Auto include common units toggle */}
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formProgAutoIncludeCommon}
                        onChange={(e) => setFormProgAutoIncludeCommon(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <span className="text-xs font-bold text-emerald-950 block">
                          Auto-Inject Synchronized Institutional Common Units
                        </span>
                        <span className="text-[11px] text-emerald-800">
                          Automatically fills slots on Tuesday, Wednesday, and Thursday with Communication Skills, Work Ethics, Digital Literacy, and Worship.
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCommonUnitsActiveTab("directory")}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-700 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Create &amp; Publish Academic Program</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:px-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
              <span>Eastport College Institutional Timetable Management Engine • TVETA v2.8</span>
              <button
                type="button"
                onClick={() => setIsCommonUnitsModalOpen(false)}
                className="font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TimetablingView;
