import React, { useState, useEffect, useRef, useMemo } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  IdCard,
  QrCode,
  Printer,
  Download,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  Ban,
  CheckCircle2,
  XCircle,
  Users,
  BookOpen,
  Sliders,
  AlertTriangle,
  Eye,
  Layers,
  RotateCcw,
  Lock,
  DollarSign,
  Check,
  Building2,
  AlertCircle,
  Clock,
  Sparkles,
  X
} from "lucide-react";
import { SchoolLogo } from "../lib/logoPresets";
import { Student, SchoolClass, ClassStream, Subject, Exam, ExamMark, AcademicYear, StudentClassAttendance, StudentFeeBill, FeeReceipt } from "../types";
import { formatDate } from "../lib/dateUtils";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { saveOrOpenPdf, sanitizeExportFilename } from "../utils/studentIdCardPdf";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";

export interface ExamAccessCard {
  cardNumber: string; // e.g. "EXC-2026-0021"
  studentId: string;
  admissionNo: string;
  studentName: string;
  photoUrl?: string;
  classId: string;
  className: string;
  examId: string;
  examName: string;
  termName: string;
  academicYear: string;
  status: "VALID" | "CANCELLED" | "REPLACED";
  issuedDate: string;
  deactivatedReason?: string;
  deactivatedDate?: string;
  reprintedCount: number;
  qrPayload: string;
  registeredUnits: {
    code: string;
    name: string;
    date: string;
    time: string;
    room: string;
  }[];
}

interface ExamAccessCardModuleProps {
  students: Student[];
  classes: SchoolClass[];
  streams?: ClassStream[];
  subjects: Subject[];
  exams?: Exam[];
  examMarks?: ExamMark[];
  terms?: any[];
  years?: AcademicYear[];
  role?: string;
  currentUser?: any;
  studentAttendance?: StudentClassAttendance[];
  feeBills?: StudentFeeBill[];
  feeReceipts?: FeeReceipt[];
  profile?: {
    schoolName?: string;
    logoUrl?: string;
    tagline?: string;
    address?: string;
    phone?: string;
    email?: string;
  };
  logAction?: (action: string, details?: string) => void;
}

// Generates 8 to 12 realistic semester course units per student
export function getRegisteredUnitsForStudent(student: Student, subjects: Subject[]) {
  const classId = (student.classId || "C12-CNA").toUpperCase();
  
  if (classId.includes("CNA") || classId.includes("12") || classId.includes("MED") || classId.includes("NUR")) {
    return [
      { code: "MED 2101", name: "Human Anatomy & Physiology I", date: formatDate("2026-08-18"), time: "09:00 AM", room: "Exam Hall 1" },
      { code: "MED 2102", name: "Fundamentals of Clinical Nursing Care", date: formatDate("2026-08-19"), time: "02:00 PM", room: "Exam Hall 2" },
      { code: "MED 2103", name: "General Pharmacology & Therapeutics", date: formatDate("2026-08-20"), time: "09:00 AM", room: "Clinical Lab A" },
      { code: "MED 2104", name: "Pathophysiology & Disease Processes", date: formatDate("2026-08-21"), time: "02:00 PM", room: "Exam Hall 1" },
      { code: "MED 2105", name: "First Aid & Emergency Response", date: formatDate("2026-08-22"), time: "09:00 AM", room: "Clinical Lab B" },
      { code: "MED 2106", name: "Microbiology & Medical Parasitology", date: formatDate("2026-08-24"), time: "02:00 PM", room: "Science Lab 3" },
      { code: "MED 2107", name: "Public Health & Epidemiology", date: formatDate("2026-08-25"), time: "09:00 AM", room: "Lecture Hall A" },
      { code: "MED 2108", name: "Health Assessment & Physical Exam", date: formatDate("2026-08-26"), time: "02:00 PM", room: "Clinical Lab A" },
      { code: "MED 2109", name: "Medical Sociology & Bioethics", date: formatDate("2026-08-27"), time: "09:00 AM", room: "Exam Hall 2" },
      { code: "MED 2110", name: "Clinical Practicum & Assessment", date: formatDate("2026-08-28"), time: "02:00 PM", room: "Simulation Ward" },
      { code: "UCU 2101", name: "Academic Writing & Communication", date: formatDate("2026-08-29"), time: "09:00 AM", room: "Main Auditorium" },
      { code: "UCU 2102", name: "Healthcare Leadership & Admin", date: formatDate("2026-08-31"), time: "02:00 PM", room: "Main Auditorium" }
    ];
  } else if (classId.includes("IT") || classId.includes("DICT") || classId.includes("BIT") || classId.includes("CS") || classId.includes("C8")) {
    return [
      { code: "BIT 2101", name: "Data Structures & Algorithms", date: formatDate("2026-08-18"), time: "09:00 AM", room: "IT Lab 3" },
      { code: "BIT 2102", name: "Relational Database Systems & SQL", date: formatDate("2026-08-19"), time: "02:00 PM", room: "IT Lab 1" },
      { code: "BIT 2103", name: "Object-Oriented Software Eng.", date: formatDate("2026-08-20"), time: "09:00 AM", room: "IT Lab 2" },
      { code: "BIT 2104", name: "Computer Networks & Architecture", date: formatDate("2026-08-21"), time: "02:00 PM", room: "Lecture Hall C" },
      { code: "BIT 2105", name: "Web Development & Frameworks", date: formatDate("2026-08-22"), time: "09:00 AM", room: "IT Lab 3" },
      { code: "BIT 2106", name: "Operating Systems & Linux Admin", date: formatDate("2026-08-24"), time: "02:00 PM", room: "IT Lab 1" },
      { code: "BIT 2107", name: "Discrete Mathematics & Logic", date: formatDate("2026-08-25"), time: "09:00 AM", room: "Lecture Hall B" },
      { code: "BIT 2108", name: "Cyber Security & Information Security", date: formatDate("2026-08-26"), time: "02:00 PM", room: "IT Lab 2" },
      { code: "BIT 2109", name: "Mobile Application Development", date: formatDate("2026-08-27"), time: "09:00 AM", room: "IT Lab 3" },
      { code: "BIT 2110", name: "Cloud Infrastructure & DevOps", date: formatDate("2026-08-28"), time: "02:00 PM", room: "IT Lab 1" },
      { code: "UCU 2101", name: "Academic Writing & Study Skills", date: formatDate("2026-08-29"), time: "09:00 AM", room: "Main Auditorium" },
      { code: "UCU 2102", name: "Tech Entrepreneurship & Innovation", date: formatDate("2026-08-31"), time: "02:00 PM", room: "Main Auditorium" }
    ];
  } else if (classId.includes("BUS") || classId.includes("BM") || classId.includes("DBM") || classId.includes("G7")) {
    return [
      { code: "BUS 2101", name: "Principles of Strategic Management", date: formatDate("2026-08-18"), time: "09:00 AM", room: "Hall A" },
      { code: "BUS 2102", name: "Managerial Accounting & Control", date: formatDate("2026-08-19"), time: "02:00 PM", room: "Hall B" },
      { code: "BUS 2103", name: "Business Law & Corporate Ethics", date: formatDate("2026-08-20"), time: "09:00 AM", room: "Hall A" },
      { code: "BUS 2104", name: "Principles of Marketing & E-Commerce", date: formatDate("2026-08-21"), time: "02:00 PM", room: "Hall C" },
      { code: "BUS 2105", name: "Microeconomics & Market Analysis", date: formatDate("2026-08-22"), time: "09:00 AM", room: "Lecture Room D" },
      { code: "BUS 2106", name: "Organizational Behavior & HR", date: formatDate("2026-08-24"), time: "02:00 PM", room: "Hall B" },
      { code: "BUS 2107", name: "Financial Management & Capital", date: formatDate("2026-08-25"), time: "09:00 AM", room: "Hall A" },
      { code: "BUS 2108", name: "Quantitative Methods for Business", date: formatDate("2026-08-26"), time: "02:00 PM", room: "Hall C" },
      { code: "BUS 2109", name: "Supply Chain & Logistics Ops", date: formatDate("2026-08-27"), time: "09:00 AM", room: "Lecture Room D" },
      { code: "BUS 2110", name: "International Business Trade", date: formatDate("2026-08-28"), time: "02:00 PM", room: "Hall B" },
      { code: "UCU 2101", name: "Academic Communication & Research", date: formatDate("2026-08-29"), time: "09:00 AM", room: "Main Auditorium" },
      { code: "UCU 2102", name: "Venture Creation & Enterprise", date: formatDate("2026-08-31"), time: "02:00 PM", room: "Main Auditorium" }
    ];
  }

  // General 10 units for other courses
  return [
    { code: "GEN 2101", name: "Core Specialization Course I", date: formatDate("2026-08-18"), time: "09:00 AM", room: "Exam Hall 1" },
    { code: "GEN 2102", name: "Core Specialization Course II", date: formatDate("2026-08-19"), time: "02:00 PM", room: "Exam Hall 2" },
    { code: "GEN 2103", name: "Core Specialization Course III", date: formatDate("2026-08-20"), time: "09:00 AM", room: "Exam Hall 1" },
    { code: "GEN 2104", name: "Specialized Applied Elective I", date: formatDate("2026-08-21"), time: "02:00 PM", room: "Lab A" },
    { code: "GEN 2105", name: "Specialized Applied Elective II", date: formatDate("2026-08-22"), time: "09:00 AM", room: "Lab B" },
    { code: "GEN 2106", name: "Practical Assessment & Practicum", date: formatDate("2026-08-24"), time: "02:00 PM", room: "Main Lab" },
    { code: "GEN 2107", name: "Research Methods & Methodology", date: formatDate("2026-08-25"), time: "09:00 AM", room: "Lecture Room B" },
    { code: "GEN 2108", name: "Statistical Data Analysis", date: formatDate("2026-08-26"), time: "02:00 PM", room: "Computer Lab 1" },
    { code: "UCU 2101", name: "Academic Writing & Life Skills", date: formatDate("2026-08-27"), time: "09:00 AM", room: "Main Auditorium" },
    { code: "UCU 2102", name: "Innovation & Entrepreneurship", date: formatDate("2026-08-28"), time: "02:00 PM", room: "Main Auditorium" }
  ];
}

export default function ExamAccessCardModule(props: ExamAccessCardModuleProps) {
  const { students, classes, subjects, profile, logAction, role, currentUser, studentAttendance } = props;

  const schoolName = profile?.name || profile?.schoolName || "Eastport International Training College";
  const defaultExamName = "MAY-AUG 2026 SEMESTER FINAL EXAMINATIONS";
  const defaultTermName = "Semester 1";
  const defaultAcademicYear = "2026";

  // Role Checks
  const userRole = role || "Student";
  const isAdmin = [
    "Super Admin",
    "School Admin",
    "Admin",
    "Principal Admin",
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean",
    "Exam Officer",
    "System Auditor"
  ].includes(userRole);

  const isTeacherOrStaff = [
    "Teacher",
    "Class Teacher",
    "Accountant / Bursar",
    "Librarian",
    "Store Manager",
    "Transport Manager",
    "Hostel Warden",
    "Nurse / Clinic Officer",
    "Receptionist"
  ].includes(userRole);

  const isStudentRole = userRole === "Student";
  const isParentRole = userRole === "Parent / Guardian" || userRole === "Parent";

  // Admin Overrides State (localStorage persisted)
  const [adminGrantedIds, setAdminGrantedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("eastport_exam_card_admin_granted_v1") || "[]");
    } catch {
      return [];
    }
  });

  const [adminRevokedIds, setAdminRevokedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("eastport_exam_card_admin_revoked_v1") || "[]");
    } catch {
      return [];
    }
  });

  // State
  const [activeTab, setActiveTab] = useState<"registry" | "bulkPrint" | "scanner">("registry");
  const [selectedClassId, setSelectedClassId] = useState<string>("ALL");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [studioModalOpen, setStudioModalOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [candidateSearchInput, setCandidateSearchInput] = useState<string>("");
  const [showSearchSuggestions, setShowSearchSuggestions] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [candidateSearchModalOpen, setCandidateSearchModalOpen] = useState<boolean>(false);
  const [candidateModalQuery, setCandidateModalQuery] = useState<string>("");
  const [cardsMap, setCardsMap] = useState<Record<string, ExamAccessCard>>({});
  const [previewSide, setPreviewSide] = useState<"front" | "back" | "both">("both");
  const [examCategory, setExamCategory] = useState<"END_TERM" | "CAT">("END_TERM");
  
  // Modal states
  const [actionsModalCard, setActionsModalCard] = useState<ExamAccessCard | null>(null);
  const [actionsPreviewSide, setActionsPreviewSide] = useState<"front" | "back" | "both">("both");
  const [deactivateModalCard, setDeactivateModalCard] = useState<ExamAccessCard | null>(null);
  const [deactivationReason, setDeactivationReason] = useState<string>("Arrears in fee payment");
  const [scannerModalOpen, setScannerModalOpen] = useState<boolean>(false);
  const [scanQuery, setScanQuery] = useState<string>("");
  const [scannedCardResult, setScannedCardResult] = useState<ExamAccessCard | null>(null);
  const [scanErrorMsg, setScanErrorMsg] = useState<string>("");
  const [bulkPrintMode, setBulkPrintMode] = useState<boolean>(false);

  // QR Code Image Data URLs cache
  const [qrCodeDataUrls, setQrCodeDataUrls] = useState<Record<string, string>>({});

  // Compute student clearance & criteria
  const getStudentEligibility = (st: Student) => {
    const isCAT = examCategory === "CAT";
    
    // 1. Check if explicitly debarred by Admin with specified reason
    if (st.isExamDebarred) {
      return {
        feeBalance: st.balance !== undefined ? st.balance : 0,
        isFeeCleared: false,
        isCAT,
        attendancePct: 0,
        isAttendanceCleared: false,
        adminGranted: false,
        adminRevoked: true,
        isEligible: false,
        statusReason: `Debarred by Admin: ${st.examDebarReason || "Administrative hold placed by Institution Office."}`
      };
    }

    // 2. Fee Clearance Check:
    // End of Term / Semester Final Exam: Complete fee clearance required ($0 balance).
    // Continuous Assessment Tests (CATs): Bypassed! CATs can be taken even without fee clearance.
    const feeBalance = st.balance !== undefined ? st.balance : 0;
    const isFeeCleared = isCAT ? true : feeBalance <= 0;

    // 2. Academic Class Attendance Check (>= 75%) from Teacher/Tutor Rollbook Register
    let attendancePct = 85; // Default initial attendance if no rollbook entries yet
    if (studentAttendance && studentAttendance.length > 0) {
      const studentRecs = studentAttendance.filter((a) => a.studentId === st.id);
      if (studentRecs.length > 0) {
        const present = studentRecs.filter((a) => a.status === "Present" || a.status === "Late").length;
        attendancePct = Math.round((present / studentRecs.length) * 100);
      }
    }
    const isAttendanceCleared = attendancePct >= 75;

    // 3. Admin Overrides
    const adminGranted = adminGrantedIds.includes(st.id);
    const adminRevoked = adminRevokedIds.includes(st.id);

    // 4. Final Eligibility
    let isEligible = false;
    let statusReason = "";

    if (adminRevoked) {
      isEligible = false;
      statusReason = "Exam Access Revoked by Administration";
    } else if (adminGranted) {
      isEligible = true;
      statusReason = "Exam Access Granted via Academic Dean Waiver";
    } else if (isFeeCleared && isAttendanceCleared) {
      isEligible = true;
      statusReason = isCAT
        ? "Cleared: Met 75% Academic Class Attendance (Fee Clearance Bypassed for CATs)"
        : "Cleared: Met 100% Fee Clearance & 75% Academic Class Attendance Requirement";
    } else {
      isEligible = false;
      const missing: string[] = [];
      if (!isFeeCleared) missing.push(`Fee Balance Pending ($${feeBalance.toLocaleString()})`);
      if (!isAttendanceCleared) missing.push(`Attendance Deficit (${attendancePct}% < 75% min requirement)`);
      statusReason = `Debarred: ${missing.join(" & ")}`;
    }

    return {
      feeBalance,
      isFeeCleared,
      isCAT,
      attendancePct,
      isAttendanceCleared,
      adminGranted,
      adminRevoked,
      isEligible,
      statusReason
    };
  };

  // Student Bounding for Student / Parent
  const loggedInStudent = React.useMemo(() => {
    if (isStudentRole || isParentRole) {
      if (currentUser?.email || currentUser?.username) {
        const found = students.find(
          (s) =>
            (s as any).email === currentUser.email ||
            s.admissionNo === currentUser.username ||
            s.admissionNo === currentUser.admissionNo ||
            s.id === currentUser.studentId ||
            s.guardianEmail === currentUser.email
        );
        if (found) return found;
      }
      return students[0] || null;
    }
    return null;
  }, [students, isStudentRole, isParentRole, currentUser]);

  // Sync selectedStudentId for student/parent role
  useEffect(() => {
    if ((isStudentRole || isParentRole) && loggedInStudent) {
      setSelectedStudentId(loggedInStudent.id);
    }
  }, [loggedInStudent, isStudentRole, isParentRole]);

  // Initialize Cards for all students
  useEffect(() => {
    const saved = localStorage.getItem("eastport_exam_access_cards_v1");
    let initialMap: Record<string, ExamAccessCard> = {};

    if (saved) {
      try {
        initialMap = JSON.parse(saved);
      } catch {
        initialMap = {};
      }
    }

    const updatedMap: Record<string, ExamAccessCard> = { ...initialMap };

    students.forEach((st, idx) => {
      if (!updatedMap[st.id]) {
        const cls = classes.find((c) => c.id === st.classId);
        const className = cls ? cls.name : st.classId || "Diploma Course";
        const seq = String(idx + 101).padStart(4, "0");
        const cardNo = `EXC-2026-${seq}`;
        const units = getRegisteredUnitsForStudent(st, subjects);
        
        const payload = JSON.stringify({
          cardNo,
          studentId: st.id,
          admissionNo: st.admissionNo,
          name: st.fullName,
          programme: className,
          exam: defaultExamName,
          status: "VALID"
        });

        updatedMap[st.id] = {
          cardNumber: cardNo,
          studentId: st.id,
          admissionNo: st.admissionNo || `EITC/CBM/0${idx + 101}/026`,
          studentName: st.fullName,
          photoUrl: st.photoUrl,
          classId: st.classId,
          className,
          examId: "EXAM-2026-MAIN",
          examName: defaultExamName,
          termName: defaultTermName,
          academicYear: defaultAcademicYear,
          status: "VALID",
          issuedDate: formatDate("2026-08-01"),
          reprintedCount: 0,
          qrPayload: payload,
          registeredUnits: units
        };
      }
    });

    setCardsMap(updatedMap);
    localStorage.setItem("eastport_exam_access_cards_v1", JSON.stringify(updatedMap));
  }, [students, classes, subjects]);

  // Close search suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Generate QR code data URLs for cards
  useEffect(() => {
    const generateQRs = async () => {
      const newQrMap: Record<string, string> = {};
      for (const stId of Object.keys(cardsMap)) {
        const card = cardsMap[stId];
        if (card) {
          try {
            const dataUrl = await QRCode.toDataURL(card.cardNumber, {
              margin: 1,
              width: 150,
              color: { dark: "#0f172a", light: "#ffffff" }
            });
            newQrMap[card.cardNumber] = dataUrl;
          } catch (err) {
            console.error("Error generating QR code", err);
          }
        }
      }
      setQrCodeDataUrls(newQrMap);
    };

    if (Object.keys(cardsMap).length > 0) {
      generateQRs();
    }
  }, [cardsMap]);

  // Save changes helper
  const saveCards = (newMap: Record<string, ExamAccessCard>) => {
    setCardsMap(newMap);
    localStorage.setItem("eastport_exam_access_cards_v1", JSON.stringify(newMap));
  };

  // Toggle Admin Grant Access / Override
  const handleToggleAdminGrant = (stId: string) => {
    let updatedGranted = [...adminGrantedIds];
    let updatedRevoked = adminRevokedIds.filter((id) => id !== stId);

    if (updatedGranted.includes(stId)) {
      updatedGranted = updatedGranted.filter((id) => id !== stId);
      if (logAction) logAction("Revoked Exam Card Override", `Removed admin override for student ID ${stId}`);
    } else {
      updatedGranted.push(stId);
      if (logAction) logAction("Granted Exam Card Override", `Granted admin access override for student ID ${stId}`);
    }

    setAdminGrantedIds(updatedGranted);
    setAdminRevokedIds(updatedRevoked);
    localStorage.setItem("eastport_exam_card_admin_granted_v1", JSON.stringify(updatedGranted));
    localStorage.setItem("eastport_exam_card_admin_revoked_v1", JSON.stringify(updatedRevoked));
  };

  // Toggle Admin Revoke Access
  const handleToggleAdminRevoke = (stId: string) => {
    let updatedRevoked = [...adminRevokedIds];
    let updatedGranted = adminGrantedIds.filter((id) => id !== stId);

    if (updatedRevoked.includes(stId)) {
      updatedRevoked = updatedRevoked.filter((id) => id !== stId);
      if (logAction) logAction("Restored Exam Card Access", `Removed admin revocation for student ID ${stId}`);
    } else {
      updatedRevoked.push(stId);
      if (logAction) logAction("Revoked Exam Card Access", `Revoked exam access for student ID ${stId}`);
    }

    setAdminRevokedIds(updatedRevoked);
    setAdminGrantedIds(updatedGranted);
    localStorage.setItem("eastport_exam_card_admin_revoked_v1", JSON.stringify(updatedRevoked));
    localStorage.setItem("eastport_exam_card_admin_granted_v1", JSON.stringify(updatedGranted));
  };

  // Filtered students list
  const filteredStudents = students.filter((st) => {
    const matchesClass = selectedClassId === "ALL" || st.classId === selectedClassId;
    const matchesSearch =
      st.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (st.admissionNo && st.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesClass && matchesSearch;
  });

  // Matching candidates for search autocomplete suggestions
  const searchSuggestions = useMemo(() => {
    const q = candidateSearchInput.trim().toLowerCase();
    if (!q) return [];
    return students
      .filter((st) => {
        const matchesClass = selectedClassId === "ALL" || st.classId === selectedClassId;
        const matchesQuery =
          st.fullName.toLowerCase().includes(q) ||
          (st.admissionNo && st.admissionNo.toLowerCase().includes(q));
        return matchesClass && matchesQuery;
      })
      .slice(0, 8);
  }, [students, candidateSearchInput, selectedClassId]);

  const handleSelectCandidate = (st: Student) => {
    setSelectedStudentId(st.id);
    setCandidateSearchInput(`${st.fullName} (${st.admissionNo || "N/A"})`);
    setShowSearchSuggestions(false);
    setStudioModalOpen(true);
  };

  const handleCloseStudio = () => {
    setStudioModalOpen(false);
    setSelectedStudentId("");
    setCandidateSearchInput("");
    setShowSearchSuggestions(false);
  };

  const handleClearSelection = () => {
    setSelectedStudentId("");
    setCandidateSearchInput("");
    setSearchTerm("");
    setShowSearchSuggestions(false);
    setStudioModalOpen(false);
  };

  const handleCandidateSearch = (query: string) => {
    const q = query.trim().toLowerCase();
    setSearchTerm(query.trim());
    if (!q) {
      handleClearSelection();
      return;
    }
    const match =
      students.find(
        (st) =>
          (selectedClassId === "ALL" || st.classId === selectedClassId) &&
          (st.fullName.toLowerCase() === q || (st.admissionNo && st.admissionNo.toLowerCase() === q))
      ) ||
      students.find(
        (st) =>
          (selectedClassId === "ALL" || st.classId === selectedClassId) &&
          (st.fullName.toLowerCase().includes(q) || (st.admissionNo && st.admissionNo.toLowerCase().includes(q)))
      ) ||
      students.find(
        (st) => st.fullName.toLowerCase().includes(q) || (st.admissionNo && st.admissionNo.toLowerCase().includes(q))
      );

    if (match) {
      handleSelectCandidate(match);
    } else {
      setCandidateModalQuery(query);
      setCandidateSearchModalOpen(true);
      setShowSearchSuggestions(false);
    }
  };

  const currentStudent = (isStudentRole || isParentRole) && loggedInStudent
    ? loggedInStudent
    : selectedStudentId
    ? students.find((s) => s.id === selectedStudentId) || null
    : null;

  const currentCard = currentStudent ? cardsMap[currentStudent.id] : undefined;
  const currentEligibility = currentStudent ? getStudentEligibility(currentStudent) : undefined;

  // Deactivate card
  const handleDeactivateCard = () => {
    if (!deactivateModalCard) return;
    const stId = deactivateModalCard.studentId;
    const updated = { ...cardsMap };
    if (updated[stId]) {
      updated[stId] = {
        ...updated[stId],
        status: "CANCELLED",
        deactivatedReason: deactivationReason,
        deactivatedDate: formatDate(new Date().toISOString().split("T")[0])
      };
      saveCards(updated);
      if (actionsModalCard && actionsModalCard.studentId === stId) {
        setActionsModalCard(updated[stId]);
      }
      if (logAction) {
        logAction(
          "Deactivated Exam Access Card",
          `Card ${deactivateModalCard.cardNumber} for ${deactivateModalCard.studentName} revoked. Reason: ${deactivationReason}`
        );
      }
    }
    setDeactivateModalCard(null);
  };

  // Reactivate Card
  const handleReactivateCard = (stId: string) => {
    const updated = { ...cardsMap };
    if (updated[stId]) {
      updated[stId] = {
        ...updated[stId],
        status: "VALID",
        deactivatedReason: undefined,
        deactivatedDate: undefined
      };
      saveCards(updated);
      if (actionsModalCard && actionsModalCard.studentId === stId) {
        setActionsModalCard(updated[stId]);
      }
      if (logAction) {
        logAction("Reactivated Exam Access Card", `Card ${updated[stId].cardNumber} restored to VALID status.`);
      }
    }
  };

  // Issue Replacement Card
  const handleReplaceCard = (stId: string) => {
    const updated = { ...cardsMap };
    const oldCard = updated[stId];
    if (oldCard) {
      const randomSeq = Math.floor(1000 + Math.random() * 9000);
      const newCardNo = `EXC-2026-${randomSeq}`;
      
      const payload = JSON.stringify({
        cardNo: newCardNo,
        studentId: stId,
        admissionNo: oldCard.admissionNo,
        name: oldCard.studentName,
        programme: oldCard.className,
        exam: defaultExamName,
        status: "VALID"
      });

      updated[stId] = {
        ...oldCard,
        cardNumber: newCardNo,
        status: "VALID",
        issuedDate: formatDate(new Date().toISOString().split("T")[0]),
        deactivatedReason: undefined,
        deactivatedDate: undefined,
        reprintedCount: oldCard.reprintedCount + 1,
        qrPayload: payload
      };

      saveCards(updated);
      if (actionsModalCard && actionsModalCard.studentId === stId) {
        setActionsModalCard(updated[stId]);
      }
      if (logAction) {
        logAction("Re-issued Exam Access Card", `Replaced old card ${oldCard.cardNumber} with new card ${newCardNo}`);
      }
      alert(`New Exam Access Card Issued Successfully!\n\nNew Card Number: ${newCardNo}`);
    }
  };

  // Handle QR Scan Search
  const handlePerformScan = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return;

    let foundCard: ExamAccessCard | null = null;

    for (const stId of Object.keys(cardsMap)) {
      const card = cardsMap[stId];
      if (
        card.cardNumber.toLowerCase() === q ||
        card.admissionNo.toLowerCase() === q ||
        card.studentName.toLowerCase().includes(q) ||
        card.qrPayload.toLowerCase().includes(q)
      ) {
        foundCard = card;
        break;
      }
    }

    if (foundCard) {
      setScannedCardResult(foundCard);
      setScanErrorMsg("");
    } else {
      setScannedCardResult(null);
      setScanErrorMsg(`No registered examination card found matching "${query}".`);
    }
  };

  // Export Card as PDF (Standard CR80 85.6mm x 53.98mm with 2-column back layout for 8-12 units)
  const handleExportPdfCR80 = (card: ExamAccessCard) => {
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [85.6, 53.98]
      });

      // --- PAGE 1: FRONT OF CARD ---
      doc.setFillColor(15, 23, 42); // Navy slate-900
      doc.rect(0, 0, 85.6, 12, "F");

      // Institution Logo with crisp white circular backing
      doc.setFillColor(255, 255, 255);
      doc.circle(7.2, 6.0, 4.2, "F");
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.25);
      doc.circle(7.2, 6.0, 4.2, "S");

      try {
        doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 3.2, 2.0, 8.0, 8.0, undefined, "NONE");
      } catch (err) {
        console.warn("Could not embed logo in exam card", err);
      }

      doc.setTextColor(253, 224, 71); // Amber 300
      doc.setFont("helvetica", "bold");
      const examTitleFontSize = schoolName.length > 34 ? 4.8 : schoolName.length > 25 ? 5.4 : 6.2;
      doc.setFontSize(examTitleFontSize);
      doc.text(schoolName.toUpperCase(), 48, 4.8, { align: "center", maxWidth: 66 });

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(4.4);
      doc.text("EXAMINATION ACCESS CARD (HALL TICKET)", 48, 9.2, { align: "center" });

      // Photo Frame
      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(3, 14, 16, 20, 1, 1, "FD");

      const targetStudent = students.find((s) => s.id === card.studentId || s.admissionNo === card.admissionNo);
      let photoAdded = false;
      const photo = getProfilePhotoUrl(card.studentName, targetStudent?.gender, "student", card.photoUrl || targetStudent?.photoUrl);
      if (photo && (photo.startsWith("data:") || photo.startsWith("http") || photo.startsWith("/"))) {
        try {
          let format = "PNG";
          if (photo.includes("image/jpeg") || photo.includes("image/jpg")) format = "JPEG";
          else if (photo.includes("image/png")) format = "PNG";
          else if (photo.includes("image/webp")) format = "WEBP";

          doc.addImage(photo, format, 3.5, 14.5, 15, 19, undefined, "NONE");
          photoAdded = true;
        } catch {
          photoAdded = false;
        }
      }

      if (!photoAdded) {
        doc.setTextColor(100, 116, 139);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        const initials = card.studentName
          .split(" ")
          .map((n) => n.charAt(0))
          .filter(Boolean)
          .slice(0, 2)
          .join("")
          .toUpperCase();
        doc.text(initials, 11, 24.5, { align: "center" });
      }

      // Student Details
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.text(card.studentName.toUpperCase(), 21, 17);

      doc.setFont("courier", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(30, 58, 138);
      doc.text(`ADM: ${card.admissionNo}`, 21, 21);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.5);
      doc.setTextColor(51, 65, 85);
      const progTrunc = card.className.length > 32 ? card.className.substring(0, 32) + "..." : card.className;
      doc.text(`PROG: ${progTrunc}`, 21, 25);

      doc.setFontSize(5);
      doc.setTextColor(71, 85, 105);
      doc.text(`EXAM: ${card.examName}`, 21, 28.5);
      doc.text(`TERM: ${card.termName} (${card.academicYear}) | CARD NO: ${card.cardNumber}`, 21, 32);

      // QR Code
      const qrDataUrl = qrCodeDataUrls[card.cardNumber];
      if (qrDataUrl) {
        doc.addImage(qrDataUrl, "PNG", 68, 34, 14, 14);
      }

      // Stamp & Signature
      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.2);
      doc.circle(58, 41, 4.2, "S");
      doc.setTextColor(220, 38, 38);
      doc.setFontSize(3.5);
      doc.text("ACADEMIC", 58, 40, { align: "center" });
      doc.text("APPROVED", 58, 42.5, { align: "center" });

      doc.setTextColor(30, 41, 59);
      doc.setFont("times", "italic");
      doc.setFontSize(5);
      doc.text("Prof. A. K. Chepkwony", 38, 41);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(3.5);
      doc.text("Academic Registrar", 38, 43.5);

      // Status Ribbon
      if (card.status === "VALID") {
        doc.setFillColor(16, 185, 129);
        doc.rect(0, 48.98, 85.6, 5, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.5);
        doc.text("VALID FOR EXAMINATION HALL ENTRY", 42.8, 52.3, { align: "center" });
      } else {
        doc.setFillColor(225, 29, 72);
        doc.rect(0, 48.98, 85.6, 5, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.5);
        doc.text("CARD DEACTIVATED / REVOKED", 42.8, 52.3, { align: "center" });
      }

      // --- PAGE 2: BACK OF CARD (2-Column Grid for 8 to 12 Registered Units) ---
      doc.addPage([85.6, 53.98], "landscape");

      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 85.6, 6, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.5);
      doc.text(`AUTHORIZED COURSE UNITS (${card.registeredUnits.length} UNITS REGISTERED)`, 42.8, 4.2, { align: "center" });

      // Table Headers
      doc.setFillColor(226, 232, 240);
      doc.rect(2, 6.5, 81.6, 3.5, "F");
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(4);
      doc.text("CODE & UNIT TITLE", 3, 9);
      doc.text("ROOM", 34, 9);
      doc.text("CODE & UNIT TITLE", 44, 9);
      doc.text("ROOM", 75, 9);

      // Divide 8-12 units into 2 columns
      const units = card.registeredUnits;
      const mid = Math.ceil(units.length / 2);
      const col1 = units.slice(0, mid);
      const col2 = units.slice(mid);

      let yCol1 = 12;
      col1.forEach((u, i) => {
        if (i % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(2, yCol1 - 2.2, 39.5, 3, "F");
        }
        doc.setFont("courier", "bold");
        doc.setFontSize(3.8);
        doc.setTextColor(30, 58, 138);
        doc.text(u.code, 3, yCol1);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(3.5);
        doc.setTextColor(30, 41, 59);
        const nameTrunc = u.name.length > 18 ? u.name.substring(0, 18) + ".." : u.name;
        doc.text(nameTrunc, 12, yCol1);

        doc.setFontSize(3.2);
        doc.text(u.room, 34, yCol1);

        yCol1 += 3.2;
      });

      let yCol2 = 12;
      col2.forEach((u, i) => {
        if (i % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(43.5, yCol2 - 2.2, 39.5, 3, "F");
        }
        doc.setFont("courier", "bold");
        doc.setFontSize(3.8);
        doc.setTextColor(30, 58, 138);
        doc.text(u.code, 44, yCol2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(3.5);
        doc.setTextColor(30, 41, 59);
        const nameTrunc = u.name.length > 18 ? u.name.substring(0, 18) + ".." : u.name;
        doc.text(nameTrunc, 53, yCol2);

        doc.setFontSize(3.2);
        doc.text(u.room, 75, yCol2);

        yCol2 += 3.2;
      });

      // Bottom Warning Footer
      doc.setFillColor(241, 245, 249);
      doc.rect(0, 46.98, 85.6, 7, "F");
      doc.setTextColor(185, 28, 28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(4);
      doc.text("ONLY REGISTERED UNITS LISTED ON THIS CARD ARE PERMITTED IN EXAM HALLS.", 42.8, 50.5, { align: "center" });
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(3.5);
      doc.text(`CR80 PVC SECURITY CARD • ${card.cardNumber} • Powered by Dongle Technologies Ltd.`, 42.8, 53, { align: "center" });

      const safeAdm = sanitizeExportFilename(card.admissionNo || "ADM");
      const safeCardNo = sanitizeExportFilename(card.cardNumber || "CARD");
      saveOrOpenPdf(doc, `EXAM_CARD_${safeAdm}_${safeCardNo}.pdf`);
      
      if (logAction) {
        logAction("Exported Exam Card PDF", `Exported PVC PDF for ${card.studentName} (${card.admissionNo})`);
      }
    } catch (err) {
      console.error("PDF Export Error", err);
      alert("Unable to compile examination card PDF automatically. Please try the Print option or verify registered units.");
    }
  };

  // Print card
  const handlePrintSingleCard = () => {
    window.print();
  };

  // -------------------------------------------------------------
  // 1. TEACHER & SUPPORT STAFF ACCESS RESTRICTED VIEW
  // -------------------------------------------------------------
  if (isTeacherOrStaff) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-10 max-w-2xl mx-auto my-12 text-center shadow-lg font-sans animate-in fade-in duration-300">
        <div className="w-20 h-20 bg-rose-100 text-rose-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner border border-rose-200">
          <Lock className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-2">
          Exam Access Cards Module — Restricted Module
        </h2>
        <div className="inline-block px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold uppercase tracking-wider mb-4 border border-amber-200">
          Administrator & Student Access Only
        </div>
        <p className="text-slate-600 text-sm leading-relaxed mb-6">
          Examination Access Cards and Hall Entry Permits are restricted to Academic Administrators and individual Students. Teaching and support staff do not have authorization to view, grant, or revoke exam hall passes.
        </p>
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Security & Governance Protocol:
          </div>
          <ul className="list-disc list-inside space-y-1 text-slate-500 pl-1">
            <li>Fee Clearance Gate enforced by Bursar & Finance Office.</li>
            <li>75% Class Attendance Gate enforced by Academic Registrar & Dean.</li>
            <li>Students can access and download their individual exam cards in their Student Portal.</li>
          </ul>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. STUDENT / PARENT VIEW (VIEW ONLY THEIR OWN EXAM CARD)
  // -------------------------------------------------------------
  if (isStudentRole || isParentRole) {
    if (!loggedInStudent || !currentCard || !currentEligibility) {
      return (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 max-w-xl mx-auto my-12 shadow-sm">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h3 className="text-lg font-black text-slate-900">Student Profile Not Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            Unable to locate student records associated with your account login. Please contact the Registrar Office.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3.5 max-w-5xl mx-auto">
        {/* Student Portal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-lg">
                <IdCard className="w-8 h-8" />
              </div>
              <div>
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/10 text-amber-300 border border-white/20">
                  Student Portal • Official Hall Ticket
                </span>
                <h1 className="text-2xl font-black text-white tracking-tight mt-1">
                  My Examination Access Card
                </h1>
                <p className="text-xs text-slate-300 mt-0.5">
                  Semester 1 2026 • Registered Units Hall Entry Pass
                </p>
              </div>
            </div>

            {currentEligibility.isEligible && (
              <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-4 py-2 rounded-2xl font-bold text-xs backdrop-blur-md">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>EXAM HALL ACCESS CLEARED</span>
              </div>
            )}
          </div>
        </div>

        {/* Gate Clearance Checklist Panel */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Examination Access Clearance Criteria
            </h2>

            {/* Exam Category Switcher (End Term vs CAT) */}
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-600 pl-2">Exam Category:</span>
              <button
                type="button"
                onClick={() => setExamCategory("END_TERM")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  examCategory === "END_TERM"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                End-Term Final Exam
              </button>
              <button
                type="button"
                onClick={() => setExamCategory("CAT")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  examCategory === "CAT"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                CAT (Continuous Assessment)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Gate 1: Fee Clearance */}
            <div className={`p-4 rounded-2xl border ${currentEligibility.isFeeCleared ? "bg-emerald-50/60 border-emerald-200" : "bg-rose-50/60 border-rose-200"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase text-slate-600 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-blue-600" /> Gate 1: Fee Clearance
                </span>
                {currentEligibility.isCAT ? (
                  <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">CAT (BYPASSED)</span>
                ) : currentEligibility.isFeeCleared ? (
                  <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">CLEARED</span>
                ) : (
                  <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">ARREARS</span>
                )}
              </div>
              <p className="text-xl font-black text-slate-900">
                ${currentEligibility.feeBalance.toLocaleString()} Balance
              </p>
              <p className="text-[11px] text-slate-600 mt-1">
                {currentEligibility.isCAT
                  ? "CATs permitted regardless of fee balance (Fee clearance not required for CATs)"
                  : currentEligibility.isFeeCleared
                  ? "100% Fees Paid — Gate Cleared"
                  : "Fee balance remaining. End-term exam requires zero arrears."}
              </p>
            </div>

            {/* Gate 2: 75% Academic Class Attendance */}
            <div className={`p-4 rounded-2xl border ${currentEligibility.isAttendanceCleared ? "bg-emerald-50/60 border-emerald-200" : "bg-rose-50/60 border-rose-200"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase text-slate-600 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-indigo-600" /> Gate 2: 75% Academic Attendance
                </span>
                {currentEligibility.isAttendanceCleared ? (
                  <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">CLEARED</span>
                ) : (
                  <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">DEFICIT</span>
                )}
              </div>
              <p className="text-xl font-black text-slate-900">
                {currentEligibility.attendancePct}% Recorded
              </p>
              <p className="text-[11px] text-slate-600 mt-1">
                {currentEligibility.isAttendanceCleared ? "Met 75% minimum academic rollbook requirement" : "Below 75% academic class attendance threshold."}
              </p>
            </div>

            {/* Gate 3: Admin Status */}
            <div className="p-4 rounded-2xl border bg-slate-50 border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase text-slate-600 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-amber-600" /> Gate 3: Admin Status
                </span>
                {currentEligibility.adminGranted ? (
                  <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">DEAN WAIVER</span>
                ) : currentEligibility.adminRevoked ? (
                  <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">REVOKED</span>
                ) : (
                  <span className="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">STANDARD</span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-800 mt-2">
                {currentEligibility.statusReason}
              </p>
            </div>
          </div>
        </div>

        {/* Card Display or Lock Screen */}
        {currentEligibility.isEligible ? (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Toggle Card View:</span>
                <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex items-center gap-1">
                  <button
                    onClick={() => setPreviewSide("both")}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                      previewSide === "both" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Front & Back
                  </button>
                  <button
                    onClick={() => setPreviewSide("front")}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                      previewSide === "front" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Front
                  </button>
                  <button
                    onClick={() => setPreviewSide("back")}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                      previewSide === "back" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Back
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportPdfCR80(currentCard)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>Download PVC Card PDF</span>
                </button>
                <button
                  onClick={handlePrintSingleCard}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>Print Card</span>
                </button>
              </div>
            </div>

            {/* CR80 PVC Card Stage */}
            <div className="flex flex-wrap items-center justify-center gap-8 p-6 bg-slate-900/95 rounded-2xl border border-slate-800 shadow-inner">
              {/* FRONT */}
              {(previewSide === "both" || previewSide === "front") && (
                <div className="space-y-2 text-center">
                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">
                    PVC FRONT SIDE
                  </span>
                  <div className="w-[380px] h-[240px] bg-white rounded-2xl shadow-2xl border-2 border-slate-300 overflow-hidden relative flex flex-col justify-between text-left select-none">
                    <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white px-3 py-2 flex items-center justify-between border-b-2 border-amber-400">
                      <div className="flex items-center gap-2">
                        <SchoolLogo logoUrl={profile?.logoUrl} size={22} color="#f59e0b" />
                        <div>
                          <h2 className="text-[10px] font-black tracking-wider text-amber-300 leading-tight">
                            {schoolName.toUpperCase()}
                          </h2>
                          <p className="text-[8px] font-bold tracking-widest text-slate-200">
                            EXAMINATION ACCESS CARD
                          </p>
                        </div>
                      </div>
                      <span className="text-[8px] font-mono font-bold bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded">
                        OFFICIAL
                      </span>
                    </div>

                    <div className="p-3 flex items-start gap-3 flex-1 bg-gradient-to-b from-white to-slate-50">
                      <div className="w-16 h-20 rounded-lg border-2 border-slate-300 bg-slate-100 flex flex-col items-center justify-center text-slate-400 overflow-hidden flex-shrink-0 shadow-sm relative">
                        {currentStudent.photoUrl ? (
                          <img src={currentStudent.photoUrl} alt={currentStudent.fullName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center p-1">
                            <Users className="w-8 h-8 mx-auto text-slate-300" />
                          </div>
                        )}
                        <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[6px] text-amber-300 font-bold text-center py-0.5">
                          SEAL
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div>
                          <p className="text-[7px] font-bold text-slate-400 uppercase">Student Name</p>
                          <p className="text-[12px] font-black text-slate-900 leading-tight truncate">
                            {currentStudent.fullName.toUpperCase()}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          <div>
                            <p className="text-[7px] font-bold text-slate-400 uppercase">Admission No</p>
                            <p className="text-[10px] font-mono font-bold text-blue-900 leading-none">
                              {currentCard.admissionNo}
                            </p>
                          </div>
                          <div>
                            <p className="text-[7px] font-bold text-slate-400 uppercase">Card No</p>
                            <p className="text-[10px] font-mono font-bold text-slate-800 leading-none">
                              {currentCard.cardNumber}
                            </p>
                          </div>
                        </div>

                        <div>
                          <p className="text-[7px] font-bold text-slate-400 uppercase">Programme</p>
                          <p className="text-[9px] font-bold text-slate-800 leading-tight truncate">
                            {currentCard.className}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="px-3 py-1 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
                      <div className="w-10 h-10 bg-white p-0.5 rounded border border-slate-300 shadow-2xs flex-shrink-0">
                        {qrCodeDataUrls[currentCard.cardNumber] ? (
                          <img src={qrCodeDataUrls[currentCard.cardNumber]} alt="QR" className="w-full h-full" />
                        ) : (
                          <QrCode className="w-full h-full text-slate-400" />
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-full border border-red-500/80 flex flex-col items-center justify-center text-[5px] font-black text-red-600 bg-red-50/50 leading-none text-center transform -rotate-12">
                          <span>APPROVED</span>
                        </div>
                        <div className="text-right">
                          <p className="font-serif italic font-bold text-[9px] text-slate-900 leading-none">
                            Prof. A. K. Chepkwony
                          </p>
                          <p className="text-[6px] font-bold text-slate-500 uppercase">Academic Registrar</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-emerald-600 text-white text-[8px] font-black tracking-wider text-center py-0.5 flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-200" />
                      <span>VALID FOR EXAMINATION ENTRY</span>
                    </div>
                  </div>
                </div>
              )}

              {/* BACK (Multi-unit 8-12 units grid) */}
              {(previewSide === "both" || previewSide === "back") && (
                <div className="space-y-2 text-center">
                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">
                    PVC BACK SIDE ({currentCard.registeredUnits.length} UNITS)
                  </span>
                  <div className="w-[380px] h-[240px] bg-white rounded-2xl shadow-2xl border-2 border-slate-300 overflow-hidden relative flex flex-col justify-between text-left select-none">
                    <div className="bg-slate-900 text-white px-3 py-1 text-center border-b border-slate-700">
                      <h3 className="text-[9px] font-black tracking-widest text-amber-300 uppercase">
                        REGISTERED COURSE UNITS ({currentCard.registeredUnits.length})
                      </h3>
                    </div>

                    <div className="p-2 flex-1 flex flex-col justify-start overflow-hidden bg-slate-50">
                      <div className="w-full text-[7.5px] border border-slate-200 rounded-lg overflow-hidden bg-white">
                        <div className="bg-slate-200 text-slate-900 font-black grid grid-cols-12 px-2 py-0.5 text-left text-[7px]">
                          <span className="col-span-3">CODE</span>
                          <span className="col-span-5">COURSE UNIT</span>
                          <span className="col-span-2">DATE</span>
                          <span className="col-span-2 text-right pr-1">ROOM</span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-[165px] overflow-y-auto">
                          {currentCard.registeredUnits.map((u, idx) => (
                            <div key={idx} className="grid grid-cols-12 px-2 py-0.75 text-[7px] items-center hover:bg-blue-50">
                              <span className="col-span-3 font-mono font-bold text-blue-900 truncate">{u.code}</span>
                              <span className="col-span-5 font-bold text-slate-800 truncate pr-1">{u.name}</span>
                              <span className="col-span-2 text-slate-600 text-[6.5px]">{formatDate(u.date)}</span>
                              <span className="col-span-2 font-bold text-slate-800 text-right pr-1 truncate">{u.room}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-900 text-white p-1 text-center border-t border-slate-700">
                      <p className="text-[7px] font-black text-rose-400">
                        ONLY UNITS LISTED ON THIS CARD ARE AUTHORIZED IN EXAM HALL.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Units Matrix */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Your Approved Course Units Schedule ({currentCard.registeredUnits.length} Units)
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {currentCard.registeredUnits.map((u, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                    <span className="font-mono font-black text-xs text-blue-900 block">{u.code}</span>
                    <span className="font-bold text-xs text-slate-800 block mt-0.5">{u.name}</span>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                      <span>{formatDate(u.date)} • {u.time}</span>
                      <span className="font-bold text-slate-800">{u.room}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-8 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 bg-rose-100 text-rose-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Ban className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-rose-950 uppercase tracking-wide">
              Examination Access Debarred
            </h2>
            <p className="text-xs text-rose-800 max-w-lg mx-auto font-medium">
              Your examination access card is currently locked because you have not satisfied all required clearance gates for Semester 1 2026 examinations.
            </p>
            <div className="p-4 bg-white rounded-2xl border border-rose-200 max-w-md mx-auto text-left space-y-2 text-xs">
              <span className="font-black text-slate-900 block">Clearance Requirements:</span>
              <div className="flex items-center gap-2">
                {currentEligibility.isFeeCleared ? <Check className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                <span className={currentEligibility.isFeeCleared ? "text-emerald-700 font-bold" : "text-rose-700 font-bold"}>
                  Fee Clearance Gate ($0.00 Balance)
                </span>
              </div>
              <div className="flex items-center gap-2">
                {currentEligibility.isAttendanceCleared ? <Check className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                <span className={currentEligibility.isAttendanceCleared ? "text-emerald-700 font-bold" : "text-rose-700 font-bold"}>
                  Class Attendance Gate (≥ 75% Requirement)
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 italic">
              Need assistance? Visit the Bursar or Academic Registrar office for clearance or waiver requests.
            </p>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // 3. ADMINISTRATOR CONSOLE (FULL ADMIN ACCESS & OVERRIDES)
  // -------------------------------------------------------------
  return (
    <div className="space-y-3.5">
      {/* Module Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-700 to-slate-900 text-amber-300 flex items-center justify-center shadow-md shadow-blue-500/20">
            <IdCard className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Examination Access Cards Administration</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                CR80 PVC • 8-12 Units Supported
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Enforce fee clearance & 75% attendance rules, manage dean waivers, issue PVC cards, and verify hall entry passes.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => {
              setScannerModalOpen(true);
              setScanQuery("");
              setScannedCardResult(null);
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs shadow-sm transition-all"
          >
            <QrCode className="w-4 h-4 text-emerald-200" />
            <span>Gatekeeper Scanner</span>
          </button>

          <button
            onClick={handlePrintSingleCard}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Current Card</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setActiveTab("registry");
              setBulkPrintMode(false);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeTab === "registry" && !bulkPrintMode
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>Access Cards Directory ({Object.keys(cardsMap).length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("bulkPrint");
              setBulkPrintMode(true);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeTab === "bulkPrint" || bulkPrintMode
                ? "bg-amber-500 text-slate-950 font-black shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Batch Printing</span>
          </button>
        </div>

        {/* Search & Class Filter */}
        <div className="flex items-center gap-2 flex-grow sm:flex-grow-0 justify-end">
          <div ref={searchContainerRef} className="relative z-30">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search candidate by Adm No or Name..."
                value={candidateSearchInput}
                onFocus={() => setShowSearchSuggestions(true)}
                onChange={(e) => {
                  setCandidateSearchInput(e.target.value);
                  setSearchTerm(e.target.value);
                  setShowSearchSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleCandidateSearch(candidateSearchInput);
                  } else if (e.key === "Escape") {
                    setShowSearchSuggestions(false);
                  }
                }}
                className="pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 shadow-2xs"
              />
              {candidateSearchInput && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold w-4 h-4 flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Live Autocomplete Suggestions Floating Dropdown */}
            {showSearchSuggestions && candidateSearchInput.trim().length > 0 && (
              <div className="absolute right-0 top-full mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-50 w-80 max-h-80 flex flex-col animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="p-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>Matching Candidates ({searchSuggestions.length})</span>
                  <span className="text-[10px] text-slate-400">Click to inspect</span>
                </div>

                <div className="overflow-y-auto divide-y divide-slate-100 p-1">
                  {searchSuggestions.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 space-y-1">
                      <p className="text-xs font-bold text-slate-600">No candidate found</p>
                      <button
                        type="button"
                        onClick={() => {
                          setCandidateModalQuery(candidateSearchInput);
                          setCandidateSearchModalOpen(true);
                          setShowSearchSuggestions(false);
                        }}
                        className="text-xs font-bold text-blue-600 hover:underline inline-block cursor-pointer"
                      >
                        Browse Directory &rarr;
                      </button>
                    </div>
                  ) : (
                    searchSuggestions.map((st) => {
                      const elig = getStudentEligibility(st);
                      const cls = classes.find((c) => c.id === st.classId);

                      return (
                        <div
                          key={st.id}
                          onClick={() => handleSelectCandidate(st)}
                          className="p-2 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 hover:bg-blue-50/70"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center font-black text-slate-600 text-xs shrink-0">
                              {st.photoUrl ? (
                                <img src={st.photoUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                st.fullName.substring(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-xs text-slate-900 truncate">{st.fullName}</p>
                              <div className="flex items-center gap-1 text-[10px] text-slate-500">
                                <span className="font-mono font-bold text-blue-900">
                                  {st.admissionNo || "N/A"}
                                </span>
                                <span>•</span>
                                <span className="truncate">{cls?.name || "Programme"}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {elig.isEligible ? (
                              <span className="px-1.5 py-0.5 rounded text-[8.5px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                CLEARED
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[8.5px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                                DEBARRED
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="ALL">All Programmes / Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ADMIN TAB: BATCH PRINTING VIEW */}
      {(activeTab === "bulkPrint" || bulkPrintMode) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-500" />
                Batch Examination Access Cards Sheet
              </h2>
              <p className="text-xs text-slate-500">
                Print official CR80 hall tickets for all cleared students ({filteredStudents.filter((s) => getStudentEligibility(s).isEligible).length} Cleared Candidates in current selection).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintSingleCard}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                <span>Print All Filtered Cards</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab("registry");
                  setBulkPrintMode(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Back to Directory
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.map((st) => {
              const card = cardsMap[st.id];
              const elig = getStudentEligibility(st);
              if (!card) return null;

              return (
                <div
                  key={st.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    elig.isEligible ? "bg-white border-slate-200 shadow-2xs hover:border-blue-300" : "bg-slate-50 border-slate-200 opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs">
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 truncate">{st.fullName}</p>
                      <p className="text-[10px] font-mono text-blue-900">ADM: {st.admissionNo}</p>
                    </div>
                    {elig.isEligible ? (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        CLEARED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                        DEBARRED
                      </span>
                    )}
                  </div>

                  <div className="py-2 flex items-center justify-between text-[11px] text-slate-600">
                    <span className="truncate max-w-[150px]">{card.className}</span>
                    <span className="font-mono font-bold text-slate-800">{card.cardNumber}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400 font-medium">
                      {card.registeredUnits.length} Units
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSelectCandidate(st)}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-[10px] cursor-pointer"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={() => handleExportPdfCR80(card)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[10px] cursor-pointer"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADMIN TAB 2: ACCESS CARDS DIRECTORY TABLE */}
      {activeTab === "registry" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-black text-slate-900">Registered Examination Access Cards Directory</h2>
              <p className="text-xs text-slate-500">
                Grant or revoke exam access, enforce fee clearance & 75% attendance rules.
              </p>
            </div>
            <span className="text-xs font-bold bg-slate-100 text-slate-800 px-3 py-1 rounded-xl">
              Total Candidates: {filteredStudents.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <th className="p-3">Student Candidate</th>
                  <th className="p-3">Programme</th>
                  <th className="p-3">Fee Clearance Gate</th>
                  <th className="p-3">75% Attendance Gate</th>
                  <th className="p-3">Registered Units</th>
                  <th className="p-3">Exam Access Status</th>
                  <th className="p-3 text-right">Admin Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((st) => {
                  const elig = getStudentEligibility(st);
                  const card = cardsMap[st.id];

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 cursor-pointer" onClick={() => handleSelectCandidate(st)}>
                        <p className="font-extrabold text-slate-900 hover:text-blue-600 transition-colors">{st.fullName}</p>
                        <p className="text-[10px] font-mono text-blue-900">ADM: {st.admissionNo}</p>
                      </td>
                      <td className="p-3 font-medium text-slate-700">
                        {card?.className || st.classId}
                      </td>
                      <td className="p-3">
                        {elig.isFeeCleared ? (
                          <span className="font-medium text-slate-900">Cleared ($0)</span>
                        ) : (
                          <span className="font-semibold text-rose-600">Balance: ${elig.feeBalance.toLocaleString()}</span>
                        )}
                      </td>
                      <td className="p-3">
                        {elig.isAttendanceCleared ? (
                          <span className="font-medium text-slate-900">{elig.attendancePct}% (Met)</span>
                        ) : (
                          <span className="font-semibold text-rose-600">{elig.attendancePct}% (&lt;75%)</span>
                        )}
                      </td>
                      <td className="p-3 font-medium text-slate-800">
                        {card?.registeredUnits.length || 10} Units
                      </td>
                      <td className="p-3">
                        {elig.isEligible ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs">
                            <CheckCircle2 className="w-3 h-3" /> CLEARED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-2xs">
                            <XCircle className="w-3 h-3" /> DEBARRED
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleToggleAdminGrant(st.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                              elig.adminGranted
                                ? "bg-amber-500 text-slate-950 font-black"
                                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                            }`}
                          >
                            {elig.adminGranted ? "Dean Waiver" : "Grant Access"}
                          </button>
                          <button
                            onClick={() => handleToggleAdminRevoke(st.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                              elig.adminRevoked
                                ? "bg-rose-600 text-white font-black"
                                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                            }`}
                          >
                            {elig.adminRevoked ? "Revoked" : "Revoke"}
                          </button>
                          {card && (
                            <button
                              onClick={() => handleSelectCandidate(st)}
                              className="px-2 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold text-[10px] hover:bg-blue-100 cursor-pointer flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Inspect</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: CANDIDATE CARD STUDIO & INSPECTION (POPUPS ON CANDIDATE SELECTION) */}
      {studioModalOpen && currentStudent && currentCard && currentEligibility && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Studio Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0">
                  <IdCard className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-white tracking-tight truncate">
                      {currentStudent.fullName}
                    </h3>
                    <span className="font-mono text-xs font-bold text-amber-300 bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                      ADM: {currentStudent.admissionNo || "N/A"}
                    </span>
                    {currentEligibility.isEligible ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-slate-950">
                        <ShieldCheck className="w-3 h-3" /> CLEARED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
                        <ShieldAlert className="w-3 h-3" /> DEBARRED
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 truncate mt-0.5">
                    {currentCard.className} • Card No: <span className="font-mono text-amber-300 font-bold">{currentCard.cardNumber}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleAdminGrant(currentStudent.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    currentEligibility.adminGranted
                      ? "bg-amber-400 hover:bg-amber-300 text-slate-950 font-black shadow-sm"
                      : "bg-white/10 hover:bg-white/20 text-amber-300 border border-amber-400/30"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{currentEligibility.adminGranted ? "Dean Waiver Active" : "Grant Dean Waiver"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCloseStudio}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center transition-colors cursor-pointer"
                  title="Close Studio"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Studio Modal Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Gate Clearance Checklist Panel */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-200">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    Examination Access Clearance Gates
                  </h4>

                  {/* Exam Category Switcher (End Term vs CAT) */}
                  <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 pl-1.5">Exam Category:</span>
                    <button
                      type="button"
                      onClick={() => setExamCategory("END_TERM")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        examCategory === "END_TERM"
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      End-Term Final Exam
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamCategory("CAT")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        examCategory === "CAT"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      CAT (Continuous Assessment)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Gate 1: Fee Clearance */}
                  <div className={`p-3 rounded-xl border ${currentEligibility.isFeeCleared ? "bg-emerald-50/70 border-emerald-200" : "bg-rose-50/70 border-rose-200"}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black uppercase text-slate-600 flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-blue-600" /> Gate 1: Fee Clearance
                      </span>
                      {currentEligibility.isCAT ? (
                        <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">CAT BYPASS</span>
                      ) : currentEligibility.isFeeCleared ? (
                        <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">CLEARED</span>
                      ) : (
                        <span className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">ARREARS</span>
                      )}
                    </div>
                    <p className="text-base font-black text-slate-900">
                      ${currentEligibility.feeBalance.toLocaleString()} Balance
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {currentEligibility.isCAT
                        ? "Fee clearance not required for CATs."
                        : currentEligibility.isFeeCleared
                        ? "100% Fees Paid — Gate Cleared"
                        : "Requires zero arrears for end-term."}
                    </p>
                  </div>

                  {/* Gate 2: 75% Academic Class Attendance */}
                  <div className={`p-3 rounded-xl border ${currentEligibility.isAttendanceCleared ? "bg-emerald-50/70 border-emerald-200" : "bg-rose-50/70 border-rose-200"}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black uppercase text-slate-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" /> Gate 2: 75% Attendance
                      </span>
                      {currentEligibility.isAttendanceCleared ? (
                        <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">CLEARED</span>
                      ) : (
                        <span className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">DEFICIT</span>
                      )}
                    </div>
                    <p className="text-base font-black text-slate-900">
                      {currentEligibility.attendancePct}% Recorded
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {currentEligibility.isAttendanceCleared ? "Met 75% threshold." : "Below 75% rollbook threshold."}
                    </p>
                  </div>

                  {/* Gate 3: Admin Status */}
                  <div className="p-3 rounded-xl border bg-white border-slate-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black uppercase text-slate-600 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-amber-600" /> Gate 3: Admin Status
                      </span>
                      {currentEligibility.adminGranted ? (
                        <span className="bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full">DEAN WAIVER</span>
                      ) : currentEligibility.adminRevoked ? (
                        <span className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">REVOKED</span>
                      ) : (
                        <span className="bg-blue-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">STANDARD</span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1">
                      {currentEligibility.statusReason}
                    </p>
                  </div>
                </div>
              </div>

              {/* PVC Card Stage Header & View Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Card View:</span>
                  <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewSide("both")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        previewSide === "both" ? "bg-slate-900 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Front & Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSide("front")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        previewSide === "front" ? "bg-slate-900 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Front Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSide("back")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        previewSide === "back" ? "bg-slate-900 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Back Only ({currentCard.registeredUnits.length} Units)
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-mono">
                    Format: Standard CR80 PVC (85.6mm × 53.98mm)
                  </span>
                </div>
              </div>

              {/* PVC Card Stage Display */}
              <div className="bg-slate-900 rounded-2xl p-6 flex flex-wrap items-center justify-center gap-6 shadow-inner border border-slate-800 min-h-[300px]">
                {/* FRONT OF CARD */}
                {(previewSide === "both" || previewSide === "front") && (
                  <div className="space-y-2 text-center">
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">
                      CR80 PVC FRONT SIDE
                    </span>
                    <div className="w-[380px] h-[240px] bg-white rounded-2xl shadow-2xl border-2 border-slate-300 overflow-hidden relative flex flex-col justify-between text-left select-none">
                      {/* Top Header */}
                      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white px-3 py-1.5 flex items-center justify-between border-b border-amber-400/40">
                        <div className="flex items-center gap-2">
                          <SchoolLogo logoUrl={profile?.logoUrl} schoolName={schoolName} className="w-6 h-6 object-contain filter drop-shadow" />
                          <div>
                            <h2 className="text-[8.5px] font-black tracking-tight text-amber-300 uppercase leading-tight line-clamp-1">
                              {schoolName}
                            </h2>
                            <p className="text-[6.5px] font-bold text-slate-300 tracking-wider">
                              OFFICIAL EXAMINATION ACCESS CARD • 2026
                            </p>
                          </div>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[6.5px] uppercase tracking-wider">
                          CR80 PVC
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-3 flex items-start gap-3 flex-1 bg-gradient-to-b from-white to-slate-50">
                        {/* Student Photo */}
                        <div className="w-20 h-24 rounded-xl border-2 border-slate-300 overflow-hidden bg-slate-100 flex items-center justify-center font-black text-slate-400 text-sm shadow-sm flex-shrink-0 relative">
                          {currentStudent.photoUrl ? (
                            <img src={currentStudent.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span>{currentStudent.fullName.substring(0, 2).toUpperCase()}</span>
                          )}
                          <div className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-[6px] font-bold text-white text-center py-0.5">
                            CANDIDATE
                          </div>
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div>
                            <p className="text-[7px] font-bold text-slate-400 uppercase">Candidate Full Name</p>
                            <h3 className="text-[11px] font-black text-slate-900 leading-tight uppercase truncate">
                              {currentStudent.fullName}
                            </h3>
                          </div>

                          <div className="grid grid-cols-2 gap-1 pt-0.5">
                            <div>
                              <p className="text-[7px] font-bold text-slate-400 uppercase">Admission No</p>
                              <p className="text-[9px] font-mono font-bold text-blue-900 truncate">
                                {currentStudent.admissionNo || "N/A"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[7px] font-bold text-slate-400 uppercase">Card Serial</p>
                              <p className="text-[9px] font-mono font-bold text-slate-700 truncate">
                                {currentCard.cardNumber}
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="text-[7px] font-bold text-slate-400 uppercase">Programme</p>
                            <p className="text-[9px] font-bold text-slate-800 leading-tight truncate">
                              {currentCard.className}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Footer & QR */}
                      <div className="px-3 py-1 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
                        <div className="w-10 h-10 bg-white p-0.5 rounded border border-slate-300 shadow-2xs flex-shrink-0">
                          {qrCodeDataUrls[currentCard.cardNumber] ? (
                            <img src={qrCodeDataUrls[currentCard.cardNumber]} alt="QR" className="w-full h-full" />
                          ) : (
                            <QrCode className="w-full h-full text-slate-400" />
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-full border border-red-500/80 flex flex-col items-center justify-center text-[5px] font-black text-red-600 bg-red-50/50 leading-none text-center transform -rotate-12">
                            <span>APPROVED</span>
                          </div>
                          <div className="text-right">
                            <p className="font-serif italic font-bold text-[9px] text-slate-900 leading-none">
                              Prof. A. K. Chepkwony
                            </p>
                            <p className="text-[6px] font-bold text-slate-500 uppercase">Academic Registrar</p>
                          </div>
                        </div>
                      </div>

                      {/* Status Banner */}
                      {currentEligibility.isEligible ? (
                        <div className="bg-emerald-600 text-white text-[8px] font-black tracking-wider text-center py-0.5 flex items-center justify-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-200" />
                          <span>VALID FOR EXAMINATION ENTRY</span>
                        </div>
                      ) : (
                        <div className="bg-rose-600 text-white text-[8px] font-black tracking-wider text-center py-0.5 flex items-center justify-center gap-1">
                          <ShieldAlert className="w-3 h-3 text-rose-200" />
                          <span>EXAM ACCESS DEBARRED — ENTRY RESTRICTED</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* BACK OF CARD (Multi-unit 8-12 units grid) */}
                {(previewSide === "both" || previewSide === "back") && (
                  <div className="space-y-2 text-center">
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">
                      CR80 PVC BACK SIDE ({currentCard.registeredUnits.length} UNITS)
                    </span>
                    <div className="w-[380px] h-[240px] bg-white rounded-2xl shadow-2xl border-2 border-slate-300 overflow-hidden relative flex flex-col justify-between text-left select-none">
                      <div className="bg-slate-900 text-white px-3 py-1 text-center border-b border-slate-700">
                        <h4 className="text-[9px] font-black tracking-widest text-amber-300 uppercase">
                          AUTHORIZED COURSE UNITS ({currentCard.registeredUnits.length})
                        </h4>
                      </div>

                      <div className="p-2 flex-1 flex flex-col justify-start overflow-hidden bg-slate-50">
                        <div className="w-full text-[7.5px] border border-slate-200 rounded-lg overflow-hidden bg-white">
                          <div className="bg-slate-200 text-slate-900 font-black grid grid-cols-12 px-2 py-0.5 text-left text-[7px]">
                            <span className="col-span-3">CODE</span>
                            <span className="col-span-5">COURSE UNIT</span>
                            <span className="col-span-2">DATE</span>
                            <span className="col-span-2 text-right pr-1">ROOM</span>
                          </div>
                          <div className="divide-y divide-slate-100 max-h-[165px] overflow-y-auto">
                            {currentCard.registeredUnits.map((u, idx) => (
                              <div key={idx} className="grid grid-cols-12 px-2 py-0.75 text-[7px] items-center hover:bg-blue-50">
                                <span className="col-span-3 font-mono font-bold text-blue-900 truncate">{u.code}</span>
                                <span className="col-span-5 font-bold text-slate-800 truncate pr-1">{u.name}</span>
                                <span className="col-span-2 text-slate-600 text-[6.5px]">{formatDate(u.date)}</span>
                                <span className="col-span-2 font-bold text-slate-800 text-right pr-1 truncate">{u.room}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-900 text-white p-1 text-center border-t border-slate-700">
                        <p className="text-[7px] font-black text-rose-400">
                          ONLY UNITS LISTED ON THIS CARD ARE AUTHORIZED IN EXAM HALL.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Registered Units Schedule Matrix */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    Approved Registered Course Units Matrix ({currentCard.registeredUnits.length} Units)
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {currentCard.registeredUnits.map((u, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="font-mono font-black text-xs text-blue-900 block">{u.code}</span>
                      <span className="font-bold text-xs text-slate-800 block mt-0.5">{u.name}</span>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                        <span>{formatDate(u.date)} • {u.time}</span>
                        <span className="font-bold text-slate-800">{u.room}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Studio Modal Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdfCR80(currentCard)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Export CR80 PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintSingleCard}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>Print Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleReplaceCard(currentStudent.id)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs border border-indigo-200 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Re-issue Card</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCloseStudio}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 text-xs transition-colors cursor-pointer"
              >
                Close Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ACTIONS & OPERATIONS MODAL */}
      {actionsModalCard && (() => {
        const modalStudent = students.find((s) => s.id === actionsModalCard.studentId) || currentStudent;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden p-6 space-y-4 max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
                    <Sliders className="w-5 h-5 text-blue-700" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Exam Access Card Operations</h3>
                    <p className="text-xs text-slate-500">{actionsModalCard.studentName} ({actionsModalCard.cardNumber})</p>
                  </div>
                </div>

                <button
                  onClick={() => setActionsModalCard(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto flex-1 pr-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleExportPdfCR80(actionsModalCard)}
                    className="p-4 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left transition-all flex items-start gap-3 cursor-pointer"
                  >
                    <Download className="w-6 h-6 text-blue-600 flex-shrink-0" />
                    <div>
                      <p className="font-black text-xs text-blue-950">Export CR80 PVC PDF</p>
                      <p className="text-[10px] text-blue-700 mt-0.5">Dual-sided standard PVC card with QR code</p>
                    </div>
                  </button>

                  <button
                    onClick={handlePrintSingleCard}
                    className="p-4 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-left transition-all flex items-start gap-3 cursor-pointer"
                  >
                    <Printer className="w-6 h-6 text-slate-800 flex-shrink-0" />
                    <div>
                      <p className="font-black text-xs text-slate-900">Print Card Sheet</p>
                      <p className="text-[10px] text-slate-600 mt-0.5">Send directly to connected card printer</p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleReplaceCard(actionsModalCard.studentId)}
                    className="p-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-left transition-all flex items-start gap-3 cursor-pointer"
                  >
                    <RefreshCw className="w-6 h-6 text-indigo-600 flex-shrink-0" />
                    <div>
                      <p className="font-black text-xs text-indigo-950">Issue Replacement Card</p>
                      <p className="text-[10px] text-indigo-700 mt-0.5">Re-issue card sequence & regenerate QR payload</p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleToggleAdminGrant(actionsModalCard.studentId)}
                    className="p-4 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-left transition-all flex items-start gap-3 cursor-pointer"
                  >
                    <Sparkles className="w-6 h-6 text-amber-600 flex-shrink-0" />
                    <div>
                      <p className="font-black text-xs text-amber-950">Toggle Dean Waiver</p>
                      <p className="text-[10px] text-amber-700 mt-0.5">Grant or revoke admin clearance override</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end flex-shrink-0">
                <button
                  onClick={() => setActionsModalCard(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
                >
                  Close Window
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 2: GATEKEEPER QR SCANNER */}
      {scannerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden space-y-4 p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Exam Room Gatekeeper Verification</h3>
                  <p className="text-xs text-slate-500">Scan QR Code or lookup Card / Admission Number</p>
                </div>
              </div>

              <button
                onClick={() => setScannerModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">Enter Card Number or Admission Number:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. EXC-2026-0021 or EITC/CNA/0021/025"
                  value={scanQuery}
                  onChange={(e) => {
                    setScanQuery(e.target.value);
                    handlePerformScan(e.target.value);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                />
                <button
                  onClick={() => handlePerformScan(scanQuery)}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                >
                  Verify
                </button>
              </div>
            </div>

            {scanErrorMsg && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                <span>{scanErrorMsg}</span>
              </div>
            )}

            {scannedCardResult && (
              <div className="space-y-4 pt-2">
                {scannedCardResult.status === "VALID" ? (
                  <div className="p-4 rounded-2xl bg-emerald-600 text-white shadow-lg border border-emerald-500 text-center space-y-1">
                    <div className="flex items-center justify-center gap-2">
                      <ShieldCheck className="w-6 h-6 text-emerald-200" />
                      <h4 className="text-base font-black uppercase tracking-wide">
                        AUTHORIZATION CONFIRMED — PERMITTED TO ENTER EXAM HALL
                      </h4>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-rose-600 text-white shadow-lg border border-rose-500 text-center space-y-1">
                    <div className="flex items-center justify-center gap-2">
                      <ShieldAlert className="w-6 h-6 text-rose-200" />
                      <h4 className="text-base font-black uppercase tracking-wide">
                        ACCESS DENIED — CARD DEACTIVATED / REVOKED
                      </h4>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <p className="font-black text-slate-900 text-sm">{scannedCardResult.studentName}</p>
                  <p className="font-mono text-blue-900 font-bold">ADM: {scannedCardResult.admissionNo}</p>
                  <p className="font-semibold text-slate-700">{scannedCardResult.className}</p>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Registered Units: {scannedCardResult.registeredUnits.length} course units authorized on hall pass.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CANDIDATE SEARCH & SELECTION MODAL */}
      {candidateSearchModalOpen && (
        <div className="fixed inset-0 z-[300] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md">
                  <Search className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">Search & Select Candidate Student</h3>
                  <p className="text-xs text-slate-300 font-medium">
                    Search by Admission Number or Full Name across all programs
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCandidateSearchModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Type Admission No (e.g. 001) or student name..."
                  value={candidateModalQuery}
                  onChange={(e) => setCandidateModalQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {(() => {
                const q = candidateModalQuery.trim().toLowerCase();
                const matchedList = students.filter(
                  (st) =>
                    !q ||
                    st.fullName.toLowerCase().includes(q) ||
                    (st.admissionNo && st.admissionNo.toLowerCase().includes(q))
                );

                if (matchedList.length === 0) {
                  return (
                    <div className="py-12 text-center text-slate-400 space-y-2">
                      <Users className="w-10 h-10 mx-auto text-slate-300 opacity-60" />
                      <p className="text-xs font-bold text-slate-500">No matching candidate students found for "{candidateModalQuery}"</p>
                    </div>
                  );
                }

                return matchedList.map((st) => {
                  const elig = getStudentEligibility(st);
                  const cls = classes.find((c) => c.id === st.classId);
                  const isSelected = selectedStudentId === st.id;

                  return (
                    <div
                      key={st.id}
                      onClick={() => {
                        handleSelectCandidate(st);
                        setCandidateSearchModalOpen(false);
                      }}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-blue-50/80 border-blue-300 shadow-2xs"
                          : "bg-white hover:bg-slate-50 border-slate-200/80"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center font-black text-slate-600 text-xs shrink-0">
                          {st.photoUrl ? (
                            <img src={st.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            st.fullName.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-slate-900 text-xs truncate">{st.fullName}</h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono font-bold text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              ADM: {st.admissionNo || "N/A"}
                            </span>
                            <span className="truncate">{cls?.name || "Program Cohort"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {elig.isEligible ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                            CLEARED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                            DEBARRED
                          </span>
                        )}
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-1 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>Click any student record to inspect and manage hall access.</span>
              <button
                type="button"
                onClick={() => setCandidateSearchModalOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 transition-colors cursor-pointer"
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
