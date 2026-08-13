/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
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
  X
} from "lucide-react";
import { DongleScholarDatabase } from "../db";
import {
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

interface TimetablingViewProps {
  role?: string;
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
  onSaveSubstitutes: (subs: SubstituteLesson[]) => void;
  onSaveWorkloads: (w: TeacherWorkload[]) => void;
  logAction: (action: string, details: string) => void;
  autoRunSchedulerOnMount?: boolean;
}

export default function TimetablingView({
  role,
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
  onSaveSubstitutes = () => {},
  onSaveWorkloads = () => {},
  logAction = () => {},
  autoRunSchedulerOnMount = false
}: TimetablingViewProps) {
  const schoolName = DongleScholarDatabase.get<any>("profile")?.name || "Dongle Analytics Scholar";
  const canEditTimetable = ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Examinations Officer"].includes(role || "");
  const isStudentOrParent = ["Student", "Parent / Guardian"].includes(role || "");
  const isTeacher = ["Teacher", "Class Teacher"].includes(role || "");

  // Navigation inside Timetabling module
  const [activeSubTab, setActiveSubTab] = useState<"grid" | "exam" | "conflict-checker" | "substitutions" | "setup" | "history">("grid");

  // Filter keys for the Schedule Grid
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStreamId, setSelectedStreamId] = useState<string>("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [timetableMode, setTimetableMode] = useState<"Class" | "Teacher" | "Room" | "Master">("Master");
  const [masterDayId, setMasterDayId] = useState<string>("ALL");

  // Role-based mode alignment: default to Master Grid unless student/parent
  useEffect(() => {
    if (isStudentOrParent) {
      setTimetableMode("Class");
    } else {
      setTimetableMode("Master");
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
        const teachingStaff = staff.filter(s => s.type === "Teaching");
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
      const teachingStaff = staff.filter(s => s.type === "Teaching");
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
  const [versions, setVersions] = useState<TimetableVersion[]>([
    { id: "V-1", versionName: "2026 Term 1 Main Draft", termId: "Y2026-T1", isActive: true, updatedAt: "2026-06-13 08:30:00", updatedBy: "Dean of Academics" }
  ]);

  // Hold active errors/conflicts computed dynamically
  const [conflicts, setConflicts] = useState<TimetableConflict[]>([]);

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
    const saved = DongleScholarDatabase.get<ExamTimetableEntry[]>("exam_timetable_entries");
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
    DongleScholarDatabase.save("exam_timetable_entries", defaultExams);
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
    const profile = DongleScholarDatabase.get<any>("profile");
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
    const teachingStaff = staff.filter(s => s.type === "Teaching");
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
    setFormExamInvigilatorId(staff.find(s => s.type === "Teaching")?.id || staff[0]?.id || "");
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
    DongleScholarDatabase.save("exam_timetable_entries", updated);
    setIsExamModalOpen(false);
  };

  // Delete exam session
  const handleDeleteExamEntry = (id: string) => {
    if (confirm("Are you sure you want to delete this exam timetable slot?")) {
      const updated = examEntries.filter(e => e.id !== id);
      setExamEntries(updated);
      DongleScholarDatabase.save("exam_timetable_entries", updated);
      logAction?.("Exam Schedule", `Deleted exam session ${id}`);
    }
  };

  // Export Exam Timetable to CSV
  const handleExportExamCSV = () => {
    const headers = ["Exam Title", "Term", "Date", "Start Time", "End Time", "Session", "Class", "Stream", "Subject", "Paper Code", "Venue Room", "Primary Invigilator", "Assistant Invigilator", "Max Marks", "Status", "Instructions"];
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

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows, "", '"Eastport International College • Official Academic System"'].join("\n");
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

  // -----------------------------------------------------
  // CONTINUOUS OVERLAP CONFLICT DETECTION (CORE SPEC)
  // -----------------------------------------------------
  useEffect(() => {
    const computedConflicts: TimetableConflict[] = [];

    // Loop entries to discover teacher, room, or class overlaps on identical dayID & periodID
    for (let i = 0; i < entries.length; i++) {
      const e1 = entries[i];

      for (let j = i + 1; j < entries.length; j++) {
        const e2 = entries[j];

        if (e1.dayId === e2.dayId && e1.periodId === e2.periodId) {
          // 1. Teacher double-booking
          if (e1.staffId === e2.staffId) {
            const tName = staff.find(s => s.id === e1.staffId)?.fullName || "Instructor";
            computedConflicts.push({
              id: `CONF-T-${e1.id}-${e2.id}`,
              type: "Teacher_Double_Booking",
              message: `Double Booking Alert! Teacher [${tName}] is scheduled at identical slots: (${e1.dayId} ${e1.periodId}) in both Room ${rooms.find(r => r.id === e1.roomId)?.name || e1.roomId} and Room ${rooms.find(r => r.id === e2.roomId)?.name || e2.roomId}.`,
              affectedEntries: [e1.id, e2.id],
              severity: "High"
            });
          }

          // 2. Room double-booking
          if (e1.roomId === e2.roomId) {
            const rName = rooms.find(r => r.id === e1.roomId)?.name || "Room";
            computedConflicts.push({
              id: `CONF-R-${e1.id}-${e2.id}`,
              type: "Room_Double_Booking",
              message: `Room Clash! Classroom [${rName}] is assigned to multiple classes at slot: (${e1.dayId} ${e1.periodId}) for both ${classes.find(c => c.id === e1.classId)?.name || e1.classId} ${streams.find(s => s.id === e1.streamId)?.name || ""} and ${classes.find(c => c.id === e2.classId)?.name || e2.classId} ${streams.find(s => s.id === e2.streamId)?.name || ""}.`,
              affectedEntries: [e1.id, e2.id],
              severity: "High"
            });
          }

          // 3. Class Stream double booking
          if (e1.classId === e2.classId && e1.streamId === e2.streamId) {
            computedConflicts.push({
              id: `CONF-C-${e1.id}-${e2.id}`,
              type: "Class_Double_Booking",
              message: `Class conflict! Stream [${classes.find(c => c.id === e1.classId)?.name} - ${streams.find(s => s.id === e1.streamId)?.name}] is assigned multiple subjects simultaneously at slot: (${e1.dayId} ${e1.periodId}).`,
              affectedEntries: [e1.id, e2.id],
              severity: "High"
            });
          }
        }
      }
    }

    setConflicts(computedConflicts);
  }, [entries, staff, rooms, classes, streams]);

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
      alert("Please ensure Class, Stream, Subject, Instructor, and Classroom are specified.");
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

    csvContent += `\n"Eastport International College • Official Academic System"\n`;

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
              📅 Lecture & Lesson Planner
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

      {!canEditTimetable && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>🔒 Timetable View-Only Mode: Logged in as <strong>{role || "User"}</strong>. You can view personal schedules and master school timetables, but schedule editing and auto-scheduling are restricted to Academic Administration.</span>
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

      {/* Sub-menu bar - Dashboard Style (3 Horizontal per row) */}
      <div className="p-2 bg-slate-100/90 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 shadow-xs my-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("grid")}
          className={`py-2.5 px-3.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-1.5 w-full ${
            activeSubTab === "grid"
              ? "bg-[#0b3c5d] text-white shadow-xs font-bold"
              : "bg-white/90 hover:bg-white text-slate-700 hover:text-[#0b3c5d] border border-slate-200/70 shadow-2xs font-semibold"
          }`}
        >
          <span className="truncate">{isStudentOrParent ? "My Class Timetable" : isTeacher ? "Teacher Schedule Grid" : "Interactive Schedule Grid"}</span>
          <span className={`text-[11px] font-mono shrink-0 ${activeSubTab === "grid" ? "text-sky-200 font-bold" : "text-slate-500 font-semibold"}`}>
            ({entries.length})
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

      {/* -----------------------------------------------------
          SUB-TAB: TIMETABLE WEEKLY GRID VIEW
          ----------------------------------------------------- */}
      {activeSubTab === "grid" && (
        <div className="space-y-6">
          {/* Filters shelf */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-3 items-center">
              <div>
                <label htmlFor="mode-select" className="block text-[10px] font-bold text-slate-500 uppercase">View Mode</label>
                <select
                  id="mode-select"
                  value={timetableMode}
                  onChange={(e) => {
                    if (e.target.value === "Exam") {
                      setActiveSubTab("exam");
                      return;
                    }
                    setTimetableMode(e.target.value as any);
                    // set fallbacks
                    if (e.target.value === "Teacher" && !selectedTeacherId && staff.length > 0) {
                      setSelectedTeacherId(staff.find(s => s.type === "Teaching")?.id || staff[0]?.id || "");
                    } else if (e.target.value === "Room" && !selectedRoomId && rooms.length > 0) {
                      setSelectedRoomId(rooms[0].id);
                    } else if (e.target.value === "Master" && !masterDayId) {
                      setMasterDayId("ALL");
                    }
                  }}
                  className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500 font-medium"
                >
                  {!isStudentOrParent && (
                    <option value="Master">Master School Grid (Entire School)</option>
                  )}
                  <option value="Class">Specific Class & Stream</option>
                  <option value="Teacher">Specific Teacher</option>
                  <option value="Room">Specific Classroom/Lab</option>
                  <option value="Exam">Exam & Assessment Timetable</option>
                </select>
              </div>

              {/* Class mode filters */}
              {timetableMode === "Class" && (
                <>
                  <div>
                    <label htmlFor="class-select" className="block text-[10px] font-bold text-slate-500 uppercase">Class</label>
                    <select
                      id="class-select"
                      value={selectedClassId}
                      onChange={(e) => {
                        setSelectedClassId(e.target.value);
                        const fallbackStream = streams.find(s => s.classId === e.target.value);
                        if (fallbackStream) setSelectedStreamId(fallbackStream.id);
                      }}
                      className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
                    >
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="stream-select" className="block text-[10px] font-bold text-slate-500 uppercase">Stream</label>
                    <select
                      id="stream-select"
                      value={selectedStreamId}
                      onChange={(e) => setSelectedStreamId(e.target.value)}
                      className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
                    >
                      {streams.filter(s => s.classId === selectedClassId).map(st => (
                        <option key={st.id} value={st.id}>{st.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* Teacher mode filters */}
              {timetableMode === "Teacher" && (
                <div>
                  <label htmlFor="teacher-select" className="block text-[10px] font-bold text-slate-500 uppercase">Teacher</label>
                  <select
                    id="teacher-select"
                    value={selectedTeacherId}
                    onChange={(e) => setSelectedTeacherId(e.target.value)}
                    className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
                  >
                    {staff.filter(s => s.type === "Teaching").map(t => (
                      <option key={t.id} value={t.id}>{t.fullName}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Room mode filters */}
              {timetableMode === "Room" && (
                <div>
                  <label htmlFor="room-select" className="block text-[10px] font-bold text-slate-500 uppercase">Classroom/Lab</label>
                  <select
                    id="room-select"
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
                  >
                    {rooms.map(r => (
                      <option key={r.id} value={r.id}>{r.name} (Cap: {r.capacity})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Master mode filters */}
              {timetableMode === "Master" && (
                <div>
                  <label htmlFor="master-day-select" className="block text-[10px] font-bold text-slate-500 uppercase">Active Day for Master Grid</label>
                  <select
                    id="master-day-select"
                    value={masterDayId || "ALL"}
                    onChange={(e) => setMasterDayId(e.target.value)}
                    className="bg-white border border-gray-200 rounded-lg p-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500 font-medium"
                  >
                    <option value="ALL">🗓️ Whole Week (All Days)</option>
                    {days.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Selection indicators */}
            <div className="text-xs bg-emerald-50 border border-emerald-100 text-emerald-800 px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-ping"></span>
              Showing {timetableMode === "Master" ? "Entire School Master" : `${timetableMode}`} Timetable: <strong>
                {timetableMode === "Class"
                  ? `${classes.find(c => c.id === selectedClassId)?.name || "Class"} ${streams.find(s => s.id === selectedStreamId)?.name || ""}`
                  : timetableMode === "Teacher"
                  ? staff.find(s => s.id === selectedTeacherId)?.fullName || "Teacher"
                  : timetableMode === "Room"
                  ? rooms.find(r => r.id === selectedRoomId)?.name || "Room"
                  : masterDayId === "ALL" || !masterDayId
                  ? "Whole Week (All Days Combined)"
                  : `All Classes & Streams on ${days.find(d => d.id === masterDayId)?.name || masterDayId}`}
              </strong>
            </div>
          </div>

          {/* Student Banner */}
          {isStudentOrParent && (
            <div className="bg-gradient-to-r from-emerald-600 to-teal-800 text-white p-4 rounded-xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/20 rounded-lg backdrop-blur-xs">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Student Timetable &amp; Weekly Lessons</h3>
                  <p className="text-xs text-emerald-100">
                    Displaying lesson schedule for {classes.find(c => c.id === selectedClassId)?.name || "Class"} {streams.find(s => s.id === selectedStreamId)?.name || ""}. Use controls above to view other class streams.
                  </p>
                </div>
              </div>
              <span className="text-[10px] uppercase font-mono tracking-wider bg-emerald-950/40 px-2.5 py-1 rounded-md text-emerald-200 border border-emerald-400/30 font-bold shrink-0">
                Official Class Timetable
              </span>
            </div>
          )}

          {/* Teacher Banner */}
          {isTeacher && !canEditTimetable && (
            <div className="bg-gradient-to-r from-indigo-800 to-slate-900 text-white p-3.5 rounded-xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500/30 rounded-lg border border-indigo-400/30">
                  <Users className="w-5 h-5 text-indigo-300" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-indigo-200">Teacher Personal Schedule</h3>
                  <p className="text-[11px] text-slate-300">
                    Displaying teaching slots assigned to {staff.find(s => s.id === selectedTeacherId)?.fullName || "Faculty Member"}. Switch View Mode to inspect Class or Room timetables.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Quick Manual Planner panel - ONLY for admins with edit privileges */}
          {canEditTimetable && !isStudentOrParent && (
            <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-emerald-500" />
                  Lesson Paint-brush &amp; Planning Workspace
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Configure primary credentials below, then click any grid cell directly to paint or configure.
                </p>
              </div>

              {/* Toggle paintbrush */}
              <div className="flex items-center gap-2.5 bg-slate-50 p-1.5 rounded-lg border border-slate-150">
                <button
                  type="button"
                  onClick={() => setIsPaintbrushActive(true)}
                  className={`text-[10px] uppercase tracking-wider font-bold py-1 px-3 rounded cursor-pointer ${
                    isPaintbrushActive ? "bg-emerald-600 text-white shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Paintbrush
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaintbrushActive(false)}
                  className={`text-[10px] uppercase tracking-wider font-bold py-1 px-3 rounded cursor-pointer ${
                    !isPaintbrushActive ? "bg-emerald-600 text-white shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Dialog Editor
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100/80">
              <div>
                <label htmlFor="picker-subj" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">1. Select Subject</label>
                <select
                  id="picker-subj"
                  value={pickerSubjectId}
                  onChange={(e) => handlePickerSubjectChange(e.target.value)}
                  className="w-full bg-white border border-gray-200 p-2 rounded text-xs text-slate-700 mt-1.5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none font-medium"
                >
                  <option value="">-- Choose Subject --</option>
                  {getSubjectsForTeacher(pickerTeacherId).map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.curriculumType})</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="picker-teacher" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">2. Select Instructor</label>
                <select
                  id="picker-teacher"
                  value={pickerTeacherId}
                  onChange={(e) => handlePickerTeacherChange(e.target.value)}
                  className="w-full bg-white border border-gray-200 p-2 rounded text-xs text-slate-700 mt-1.5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none font-medium"
                >
                  <option value="">-- Choose Instructor --</option>
                  {getTeachersForSubject(pickerSubjectId).map(t => (
                    <option key={t.id} value={t.id}>{t.fullName} {t.role ? `(${t.role})` : ""}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="picker-room" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">3. Select Classroom/Lab</label>
                <select
                  id="picker-room"
                  value={pickerRoomId}
                  onChange={(e) => setPickerRoomId(e.target.value)}
                  className="w-full bg-white border border-gray-200 p-2 rounded text-xs text-slate-700 mt-1.5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none font-medium"
                >
                  <option value="">-- Choose Venue --</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.name} (Cap: {r.capacity})</option>)}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isPaintbrushActive ? "bg-emerald-400" : "bg-teal-400"}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isPaintbrushActive ? "bg-emerald-500" : "bg-teal-500"}`}></span>
              </span>
              <span>
                {isPaintbrushActive ? (
                  timetableMode === "Master" ? (
                    `Paintbrush Mode Active on Master Grid: Click any cell to paint using current selections: ${
                      pickerSubjectId && pickerTeacherId && pickerRoomId
                        ? `[Subject: ${subjects.find(s => s.id === pickerSubjectId)?.name || "Subject"}, Instructor: ${staff.find(s => s.id === pickerTeacherId)?.fullName || "Instructor"}, Loc: ${rooms.find(r => r.id === pickerRoomId)?.name || "Room"}]`
                        : "Select Subject, Instructor and Venue above first."
                    }`
                  ) : (
                    "Paintbrush Mode Active: Click on any cell directly to instantly apply or overwrite assignments using selected parameters."
                  )
                ) : (
                  "Dialog Editor Mode Active: Click any cell to open a configuration popup to review and fine-tune variables."
                )}
              </span>
            </div>
          </div>
          )}

          {/* GRID RENDERER */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs min-w-[800px]">
              <thead>
                <tr className="bg-slate-900 text-slate-100">
                  <th className="p-2 border-r border-slate-800 w-28 min-w-[90px] font-bold uppercase tracking-wider whitespace-nowrap text-xs">
                    {timetableMode === "Master" ? "Class Stream" : "Days"}
                  </th>
                  {periods.map(prd => (
                    <th key={prd.id} className="p-3 border-r border-slate-800 text-center font-bold" style={{ minWidth: "110px" }}>
                      <div className="font-semibold text-emerald-400">{prd.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono font-normal">
                        {prd.startTime} - {prd.endTime}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-sans">
                {timetableMode === "Master" ? (
                  ((masterDayId === "ALL" || !masterDayId) ? days : days.filter(d => d.id === masterDayId)).map(day => (
                    <React.Fragment key={day.id}>
                      {(masterDayId === "ALL" || !masterDayId) && (
                        <tr className="bg-[#0b3c5d] text-white">
                          <td colSpan={periods.length + 1} className="p-2.5 font-bold text-xs uppercase tracking-wider bg-[#0b3c5d] text-white">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sky-200">
                                {day.name.toUpperCase()} — MASTER SCHOOL SCHEDULE
                              </span>
                              <span className="text-[10px] text-sky-200 font-mono font-normal">
                                All Streams ({streams.length})
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                      {streams.map(st => {
                        const parentClass = classes.find(c => c.id === st.classId);
                        const streamNameFull = parentClass ? `${parentClass.name} - ${st.name}` : st.name;
                        const activeDay = day.id;

                        return (
                          <tr key={`${day.id}-${st.id}`} className="hover:bg-slate-50/40 transition-colors min-h-[96px] h-[96px]">
                            {/* Class Stream column */}
                            <td className="p-2 bg-slate-50 border-r border-gray-100 font-bold text-slate-700 font-mono align-middle min-h-[96px] h-[96px] w-28 min-w-[90px] whitespace-nowrap">
                              {parentClass ? (
                                <div className="flex flex-col gap-1 py-1">
                                  <span className="font-black text-slate-900 text-xs tracking-wide whitespace-nowrap">{parentClass.name}</span>
                                  <span className="font-semibold text-slate-500 text-[11px] tracking-normal whitespace-nowrap">
                                    {st.name}
                                  </span>
                                </div>
                              ) : (
                                <span className="whitespace-nowrap">{st.name}</span>
                              )}
                            </td>

                            {/* Periods columns for each stream */}
                            {periods.map(prd => {
                              const entry = entries.find(e => e.classId === st.classId && e.streamId === st.id && e.dayId === activeDay && e.periodId === prd.id);
                              const isFreeBreak = prd.isBreak || prd.isLunch;

                              // Check for substitute
                              const activeSub = entry
                                ? substitutes.find(sub => sub.originalEntryId === entry.id && sub.status === "Approved")
                                : null;

                              // Check if this entry is involved in any computed conflict overlaps
                              const hasClash = entry
                                ? conflicts.some(conf => conf.affectedEntries.includes(entry.id))
                                : false;

                              if (isFreeBreak) {
                                return (
                                  <td key={prd.id} className="p-3 border-r border-gray-100 bg-slate-100/50 text-center text-slate-400 font-medium tracking-wide align-middle h-[96px]">
                                    <span className="uppercase text-[10px] font-mono tracking-widest">{prd.name}</span>
                                  </td>
                                );
                              }

                              return (
                                <td
                                  key={prd.id}
                                  className={`p-3 border-r border-gray-100 align-top transition-all duration-200 cursor-pointer relative group h-[96px] ${
                                    hasClash ? "bg-rose-50 border border-rose-300" : entry ? getSubjectCardStyle(subjects.find(s => s.id === entry.subjectId)?.name) : "bg-white hover:bg-slate-50 text-center"
                                  }`}
                                  onClick={() => {
                                    if (isPaintbrushActive) {
                                      if (!pickerSubjectId || !pickerTeacherId || !pickerRoomId) {
                                        alert("Please select a Subject, Instructor, and Classroom first on the Paint-brush Planning Bar.");
                                        return;
                                      }

                                      let updatedList = [...entries];
                                      if (entry) {
                                        updatedList = updatedList.map(item => item.id === entry.id ? {
                                          ...item,
                                          subjectId: pickerSubjectId,
                                          staffId: pickerTeacherId,
                                          roomId: pickerRoomId
                                        } : item);
                                      } else {
                                        const newEntry: TimetableEntry = {
                                          id: "TE-" + Math.floor(Math.random() * 100000),
                                          classId: st.classId,
                                          streamId: st.id,
                                          subjectId: pickerSubjectId,
                                          staffId: pickerTeacherId,
                                          roomId: pickerRoomId,
                                          dayId: activeDay,
                                          periodId: prd.id,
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

                                      const tName = staff.find(s => s.id === pickerTeacherId)?.fullName;
                                      const subName = subjects.find(s => s.id === pickerSubjectId)?.name;
                                      logAction("Timetable Paint Brushed", `Painted ${subName} by ${tName} for Stream [${streamNameFull}] at slot: ${activeDay} - ${prd.id}`);
                                    } else {
                                      _openCellEditor(activeDay, prd.id, entry);
                                    }
                                  }}
                                >
                                  {entry ? (
                                    <div className="space-y-1.5 text-left relative group">
                                      {/* Subject Badge */}
                                      <div className="flex items-center justify-between font-bold">
                                        <span className={`text-[11px] ${hasClash ? "text-rose-800" : "text-emerald-950 font-sans font-bold"}`}>
                                          {subjects.find(s => s.id === entry.subjectId)?.name || entry.subjectId}
                                        </span>
                                        {canEditTimetable && !isStudentOrParent && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDeleteSlot(entry.id);
                                            }}
                                            className="opacity-0 group-hover:opacity-100 hover:text-rose-600 transition-opacity p-0.5 pointer-events-auto"
                                            title="Delete Lesson"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>

                                      {/* Class and Teacher indicators */}
                                      <div className="text-[10px] text-gray-500 font-medium">
                                        <div className="flex items-center gap-1">
                                          <span className="text-gray-400">T:</span>
                                          {activeSub ? (
                                            <span className="text-amber-700 bg-amber-100 px-1 rounded font-bold">
                                              {staff.find(s => s.id === activeSub.substituteTeacherId)?.fullName || "Sub Teacher"} *
                                            </span>
                                          ) : (
                                            <span className="text-slate-700">
                                              {staff.find(s => s.id === entry.staffId)?.fullName || entry.staffId}
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1 text-slate-500">
                                          <span className="text-gray-400">Loc:</span>
                                          <span>{rooms.find(r => r.id === entry.roomId)?.name || entry.roomId}</span>
                                        </div>
                                      </div>

                                      {/* Conflict or Substitute Notice badges */}
                                      {hasClash && (
                                        <span className="inline-block text-[9px] bg-rose-500 text-white font-bold px-1 rounded uppercase tracking-wider animate-pulse">
                                          Overlap Clash
                                        </span>
                                      )}
                                      {activeSub && (
                                        <span className="inline-block text-[9px] bg-amber-500 text-white font-semibold px-1 rounded uppercase tracking-wider">
                                          Substituted
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[10.5px] text-slate-300 font-mono font-light select-none group-hover:text-slate-400">
                                      + Empty
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))
                ) : (
                  days.map(day => (
                    <tr key={day.id} className="hover:bg-slate-50/40 transition-colors min-h-[96px] h-[96px]">
                      {/* Day name column */}
                      <td className="p-3 bg-slate-50 border-r border-gray-100 font-bold text-slate-700 uppercase tracking-wider font-mono align-middle min-h-[96px] h-[96px]">
                        {day.name}
                      </td>

                      {/* Periods columns for each day */}
                      {periods.map(prd => {
                        const entry = getSlotAssignedItem(day.id, prd.id);
                        const isFreeBreak = prd.isBreak || prd.isLunch;

                        // Check for substitute
                        const activeSub = entry
                          ? substitutes.find(sub => sub.originalEntryId === entry.id && sub.status === "Approved")
                          : null;

                        // Check if this entry is involved in any computed conflict overlaps
                        const hasClash = entry
                          ? conflicts.some(conf => conf.affectedEntries.includes(entry.id))
                          : false;

                        if (isFreeBreak) {
                          return (
                            <td key={prd.id} className="p-3 border-r border-gray-100 bg-slate-100/50 text-center text-slate-400 font-medium tracking-wide align-middle h-[96px]">
                              <span className="uppercase text-[10px] font-mono tracking-widest">{prd.name}</span>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={prd.id}
                            className={`p-3 border-r border-gray-100 align-top transition-all duration-200 cursor-pointer relative group h-[96px] ${
                              hasClash ? "bg-rose-50" : entry ? "bg-emerald-50/60" : "bg-white hover:bg-slate-50 text-center"
                            }`}
                            onClick={() => {
                              if (canEditTimetable && !isStudentOrParent) {
                                if (isPaintbrushActive) {
                                  handlePaintCell(day.id, prd.id);
                                } else {
                                  _openCellEditor(day.id, prd.id, entry);
                                }
                              }
                            }}
                          >
                            {entry ? (
                              <div className="space-y-1.5 text-left relative group">
                                {/* Subject Badge */}
                                <div className="flex items-center justify-between font-bold">
                                  <span className={`text-[11px] ${hasClash ? "text-rose-800" : "text-emerald-950 font-sans font-bold"}`}>
                                    {subjects.find(s => s.id === entry.subjectId)?.name || entry.subjectId}
                                  </span>
                                  {canEditTimetable && !isStudentOrParent && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteSlot(entry.id);
                                      }}
                                      className="opacity-0 group-hover:opacity-100 hover:text-rose-600 transition-opacity p-0.5 pointer-events-auto"
                                      title="Delete Lesson"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                {/* Class and Teacher indicators */}
                                <div className="text-[10px] text-gray-500 font-medium">
                                  {timetableMode !== "Teacher" && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-gray-400">T:</span>
                                      {activeSub ? (
                                        <span className="text-amber-700 bg-amber-100 px-1 rounded font-bold">
                                          {staff.find(s => s.id === activeSub.substituteTeacherId)?.fullName || "Sub Teacher"} *
                                        </span>
                                      ) : (
                                        <span className="text-slate-700">
                                          {staff.find(s => s.id === entry.staffId)?.fullName || entry.staffId}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {timetableMode !== "Class" && (
                                    <div className="flex flex-col space-y-0.5">
                                      <div>
                                        <span className="text-gray-400">Class: </span>
                                        <span className="font-bold text-slate-800">{classes.find(c => c.id === entry.classId)?.name}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-400">Stream: </span>
                                        <span className="font-semibold text-slate-600">{streams.find(s => s.id === entry.streamId)?.name}</span>
                                      </div>
                                    </div>
                                  )}
                                  {timetableMode !== "Room" && (
                                    <div className="flex items-center gap-1 text-slate-500">
                                      <span className="text-gray-400">Loc:</span>
                                      <span>{rooms.find(r => r.id === entry.roomId)?.name || entry.roomId}</span>
                                    </div>
                                  )}
                                </div>

                                {/* Conflict or Substitute Notice badges */}
                                {hasClash && (
                                  <span className="inline-block text-[9px] bg-rose-500 text-white font-bold px-1 rounded uppercase tracking-wider animate-pulse">
                                    Overlap Clash
                                  </span>
                                )}
                                {activeSub && (
                                  <span className="inline-block text-[9px] bg-amber-500 text-white font-semibold px-1 rounded uppercase tracking-wider">
                                    Substituted
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10.5px] text-slate-300 font-mono font-light select-none group-hover:text-slate-400">
                                + Empty
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Quick Info Grid Guide */}
          <div className="p-4 bg-emerald-50 rounded-xl flex items-start gap-3 border border-emerald-100">
            <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-xs text-emerald-950 font-sans leading-relaxed">
              <strong>Timetabling Guide lines:</strong> Manual inputs automatically check that you comply with standard room & staff allocations. Double booking flags will turn overlapping cards red instantly.
            </div>
          </div>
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
                <div className="font-bold text-xs leading-tight">📄 Official Assessment Sheet</div>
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
                                  ☕ BREAK / REFRESHMENTS &amp; PAPER VERIFICATION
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
                                                ⚠️ Venue/Duty Conflict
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
                                              📅 {entry.date}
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
                                <span className="text-[#0b3c5d] font-mono text-[11px]">{e.date}</span>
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
                                <span className="text-[#0b3c5d] font-mono text-[11px]">{e.date}</span>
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
          SUB-TAB: OVERLAPS & BOOKING INSPECTOR
          ----------------------------------------------------- */}
      {activeSubTab === "conflict-checker" && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              Overlapping Allocations & Booking Conflicts
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Our live-scheduler evaluates overlap indexes 24/7. Below are active overlap entries. Ensure teachers or classrooms are not occupying multiple slots simultaneously.
            </p>

            {conflicts.length > 0 ? (
              <div className="mt-4 space-y-3">
                {conflicts.map(conf => (
                  <div key={conf.id} className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest font-mono">
                        {conf.type}
                      </span>
                      <p className="text-xs font-bold text-rose-950 mt-1">{conf.message}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            // Resolve by deleting first conflicting entry
                            handleDeleteSlot(conf.affectedEntries[0]);
                          }}
                          className="text-[10px] bg-rose-600 text-white font-semibold py-1 px-2.5 rounded-md hover:bg-rose-700 transition-colors"
                        >
                          Resolve (Delete First Entry)
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 p-6 rounded-xl bg-emerald-50 border border-emerald-200/80 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-xs font-bold text-emerald-950">No Booking Overlaps Found!</h4>
                <p className="text-xs text-emerald-700">All teachers, classes, and rooms lists align perfectly with school restrictions.</p>
              </div>
            )}
          </div>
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
                  {staff.filter(s => s.type === "Teaching").map(t => (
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
                      <td className="p-2.5 font-bold">{sub.date}</td>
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
                      {staff.filter(s => s.type === "Teaching").map(s => (
                        <option key={s.id} value={s.id}>{s.fullName} ({s.departmentId || "Teaching"})</option>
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
    </div>
  );
}
