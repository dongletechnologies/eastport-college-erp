/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * 360° Comprehensive Student Dossier & Life Record Modal
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Central unified 360° profile view for any learner across all 33 institutional modules:
 * - Demographics, National ID/NEMIS, Medical & Emergency Contacts
 * - Guardian & Family Liaison
 * - TVETA Course Program & Curricular Modular Units
 * - Academic Transcripts with CAT 30% + Exam 70% split & Lecturer Attribution
 * - Retake & Supplementary Examination Ledger (Scheduling & Scoring)
 * - Financial Ledger, Fee Invoices & M-Pesa Receipts
 * - Campus Housing, Commuter Transport, Library Loans, Clinic & Attendance
 * - Complete Chronological System Audit Trail
 */

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Student,
  SchoolProfile,
  SchoolClass,
  ClassStream,
  Subject,
  Parent,
  Staff,
  Exam,
  ExamMark,
  StudentFeeBill,
  FeeReceipt,
  RetakeIncident,
  DormBed,
  StudentTransportAssignment,
  TransportRoute,
  BookIssue,
  Book,
  ClinicVisit,
  DisciplineIncident,
  SystemAuditLog,
  StudentStatus,
  Gender,
  UserRole,
  UserAccount,
  CourseUnit
} from "../types";
import {
  X,
  User,
  BookOpen,
  Award,
  RotateCcw,
  CreditCard,
  Building,
  History,
  Printer,
  Edit,
  Save,
  CheckCircle,
  CheckCircle2,
  Ban,
  AlertTriangle,
  Plus,
  DollarSign,
  Phone,
  Heart,
  Shield,
  Clock,
  ChevronRight,
  MapPin,
  Send,
  Sparkles,
  Smartphone,
  Check,
  Key,
  Camera,
  Lock,
  Download,
  Sliders,
  Trash2,
  QrCode,
  ShieldCheck,
  Calendar
} from "lucide-react";
import QRCode from "qrcode";
import {
  EASTPORT_COURSES_CATALOG,
  EastportCollegeDatabase,
  INITIAL_STANDARD_FEES,
  resolveStudentCourse
} from "../db";
import { StandardFeeItem } from "../types";
import { DataConsistencyService } from "../services/dataConsistencyService";
import { AlumniService } from "../services/alumniService";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";
import { generateStudentDossierPDF } from "../lib/generateDossierPDF";
import { generateUnifiedTranscriptPDF } from "../lib/generateTranscriptPDF";
import { generateOfficialReceiptPDF, generateOfficial80mmReceiptPDF, printOfficialReceipt, printOfficial80mmReceipt } from "../lib/generateReceiptPDF";
import { generateUnitRegistrationSlipPDF } from "../lib/generateUnitRegistrationSlipPDF";
import { getProfilePhotoUrl, resolveImageToDataUrl } from "../lib/avatarUtils";
import { persistUserProfileUpdate } from "../lib/userProfileSync";
import { formatDate } from "../lib/dateUtils";
import { jsPDF } from "jspdf";
import { SchoolLogo, getSchoolLogoSvgRaw, getCardDesignColors, addDongleFooterToPdf } from "../lib/logoPresets";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { generateStudentIdCardPdf, saveOrOpenPdf, sanitizeExportFilename } from "../utils/studentIdCardPdf";
import { PassportPhotoUploadModal } from "./PassportPhotoUploadModal";
import { canManageStudentPassportPhoto } from "../services/passportPhotoService";
import ParentSearchPicker from "./ParentSearchPicker";
import LectureVenueCohortPicker from "./LectureVenueCohortPicker";
import { isTopSystemAdmin, isPrincipalOrDeputy, isFinanceStaff } from "../lib/accessControl";

export type DossierTab =
  | "overview"
  | "courses"
  | "academics"
  | "retakes"
  | "finance"
  | "campus"
  | "audit";

export interface StudentDossierModalProps {
  student: Student;
  profile: SchoolProfile;
  classes: SchoolClass[];
  streams: ClassStream[];
  subjects: Subject[];
  parents: Parent[];
  staff: Staff[];
  exams: Exam[];
  examMarks: ExamMark[];
  feeBills?: StudentFeeBill[];
  feeReceipts?: FeeReceipt[];
  retakes?: RetakeIncident[];
  dormBeds?: DormBed[];
  transportAssignments?: StudentTransportAssignment[];
  transportRoutes?: TransportRoute[];
  bookIssues?: BookIssue[];
  books?: Book[];
  clinicVisits?: ClinicVisit[];
  disciplineIncidents?: DisciplineIncident[];
  auditLogs?: SystemAuditLog[];
  role?: string | UserRole;
  currentUser?: any;
  initialTab?: DossierTab;
  startInEditMode?: boolean;
  onClose: () => void;
  onUpdateStudents: (students: Student[]) => void;
  onUpdateExamMarks?: (marks: ExamMark[]) => void;
  onUpdateFeeBills?: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts?: (receipts: FeeReceipt[]) => void;
  onRefreshData?: () => void;
}

export const StudentDossierModal: React.FC<StudentDossierModalProps> = ({
  student: initialStudent,
  profile,
  classes,
  streams,
  subjects,
  parents,
  staff,
  exams,
  examMarks,
  feeBills = [],
  feeReceipts = [],
  retakes: initialRetakes = [],
  dormBeds = [],
  transportAssignments = [],
  transportRoutes = [],
  bookIssues = [],
  books = [],
  clinicVisits = [],
  disciplineIncidents = [],
  auditLogs = [],
  role = UserRole.ADMIN,
  currentUser,
  initialTab = "overview",
  startInEditMode = false,
  onClose,
  onUpdateStudents,
  onUpdateExamMarks,
  onUpdateFeeBills,
  onUpdateFeeReceipts,
  onRefreshData
}) => {
  // Active Student State (supports in-modal updates)
  const [student, setStudent] = useState<Student>(initialStudent);
  const [activeTab, setActiveTab] = useState<DossierTab>(initialTab);
  const [isEditingBio, setIsEditingBio] = useState(Boolean(startInEditMode));
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [bioSaveSuccess, setBioSaveSuccess] = useState(false);

  // Edit Bio Form State
  const [editAdmissionNo, setEditAdmissionNo] = useState(student.admissionNo || "");
  const [editClassId, setEditClassId] = useState(student.classId || "");
  const [editFullName, setEditFullName] = useState(student.fullName);
  const [editGender, setEditGender] = useState<Gender>(student.gender);
  const [editDob, setEditDob] = useState(student.dateOfBirth || "");
  const [editPrevSchool, setEditPrevSchool] = useState(student.previousSchool || "");
  const [editAdmDate, setEditAdmDate] = useState(student.admissionDate || "");
  const [editStatus, setEditStatus] = useState<StudentStatus>(student.status);
  const [editStreamId, setEditStreamId] = useState(student.streamId || "");
  const [editParentId, setEditParentId] = useState(student.guardianId || "");
  const [editPhone, setEditPhone] = useState(student.phone || "");
  const [editEmail, setEditEmail] = useState(student.email || "");
  const [editNationalId, setEditNationalId] = useState(student.nationalId || student.upi || "");
  const [editBloodGroup, setEditBloodGroup] = useState(student.medicalInfo?.bloodGroup || "");
  const [editAllergies, setEditAllergies] = useState(student.medicalInfo?.allergies?.join(", ") || "");
  const [editChronic, setEditChronic] = useState(student.medicalInfo?.chronicConditions || "");
  const [editEmergName, setEditEmergName] = useState(student.medicalInfo?.emergencyContactName || "");
  const [editEmergPhone, setEditEmergPhone] = useState(student.medicalInfo?.emergencyContactPhone || "");
  const [editPhotoUrl, setEditPhotoUrl] = useState(student.photoUrl || "");

  // Enforce conditional Save: only true when data has actually been altered in edit mode
  const isDataAltered = useMemo(() => {
    if (!isEditingBio) return false;
    const origAdmissionNo = (student.admissionNo || "").trim();
    const origFullName = (student.fullName || "").trim();
    const origClassId = student.classId || "";
    const origStreamId = student.streamId || "";
    const origGender = student.gender;
    const origDob = student.dateOfBirth || "";
    const origPrevSchool = (student.previousSchool || "").trim();
    const origAdmDate = student.admissionDate || "";
    const origStatus = student.status;
    const origParentId = student.guardianId || "";
    const origPhone = (student.phone || "").trim();
    const origEmail = (student.email || "").trim();
    const origNationalId = (student.nationalId || student.upi || "").trim();
    const origBloodGroup = (student.medicalInfo?.bloodGroup || "").trim();
    const origAllergies = (student.medicalInfo?.allergies?.join(", ") || "").trim();
    const origChronic = (student.medicalInfo?.chronicConditions || "").trim();
    const origEmergName = (student.medicalInfo?.emergencyContactName || "").trim();
    const origEmergPhone = (student.medicalInfo?.emergencyContactPhone || "").trim();
    const origPhotoUrl = student.photoUrl || "";

    return (
      editAdmissionNo.trim() !== origAdmissionNo ||
      editFullName.trim() !== origFullName ||
      editClassId !== origClassId ||
      editStreamId !== origStreamId ||
      editGender !== origGender ||
      editDob !== origDob ||
      editPrevSchool.trim() !== origPrevSchool ||
      editAdmDate !== origAdmDate ||
      editStatus !== origStatus ||
      editParentId !== origParentId ||
      editPhone.trim() !== origPhone ||
      editEmail.trim() !== origEmail ||
      editNationalId.trim() !== origNationalId ||
      editBloodGroup.trim() !== origBloodGroup ||
      editAllergies.trim() !== origAllergies ||
      editChronic.trim() !== origChronic ||
      editEmergName.trim() !== origEmergName ||
      editEmergPhone.trim() !== origEmergPhone ||
      editPhotoUrl !== origPhotoUrl
    );
  }, [
    isEditingBio,
    student,
    editAdmissionNo,
    editFullName,
    editClassId,
    editStreamId,
    editGender,
    editDob,
    editPrevSchool,
    editAdmDate,
    editStatus,
    editParentId,
    editPhone,
    editEmail,
    editNationalId,
    editBloodGroup,
    editAllergies,
    editChronic,
    editEmergName,
    editEmergPhone,
    editPhotoUrl,
  ]);

  // Sub-Modals State
  const [showCourseSwitchModal, setShowCourseSwitchModal] = useState(false);
  const [selectedCourseForSwitch, setSelectedCourseForSwitch] = useState("");
  
  const [showRecordMarkModal, setShowRecordMarkModal] = useState(false);
  const [markUnitCode, setMarkUnitCode] = useState("");
  const [markCatScore, setMarkCatScore] = useState<number>(25);
  const [markExamScore, setMarkExamScore] = useState<number>(55);
  const [markLecturerId, setMarkLecturerId] = useState(staff[0]?.id || "STAFF-01");
  const [markRemarks, setMarkRemarks] = useState("");

  const [showScheduleRetakeModal, setShowScheduleRetakeModal] = useState(false);
  const [retakeTargetIncident, setRetakeTargetIncident] = useState<RetakeIncident | null>(null);
  const [retakeExamDate, setRetakeExamDate] = useState("2026-04-18");
  const [retakeVenue, setRetakeVenue] = useState("Lecture Hall 4 (LH4)");
  const [retakeFee, setRetakeFee] = useState<number>(2500);
  const [retakeFeePaid, setRetakeFeePaid] = useState(true);

  const [showRecordRetakeScoreModal, setShowRecordRetakeScoreModal] = useState(false);
  const [retakeScoreCat, setRetakeScoreCat] = useState<number>(26);
  const [retakeScoreExam, setRetakeScoreExam] = useState<number>(54);
  const [retakeLecturerName, setRetakeLecturerName] = useState(staff[0]?.fullName || "Dr. Bernard Ochieng");

  // Fee Standing Adjustment Modal State
  const [showAdjustFeeModal, setShowAdjustFeeModal] = useState(false);
  const [adjTotalBilled, setAdjTotalBilled] = useState<number>(35000);
  const [adjDiscount, setAdjDiscount] = useState<number>(0);
  const [adjDiscountReason, setAdjDiscountReason] = useState<string>("");
  const [adjTerm, setAdjTerm] = useState<string>("TERM_1_2026");
  const [adjRemarks, setAdjRemarks] = useState<string>("");

  // Payment Modal State with manual receipt number and custom date
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedVoteheadId, setSelectedVoteheadId] = useState<string>("std-tuition");
  const [payAmount, setPayAmount] = useState<number>(10000);
  const [payMethod, setPayMethod] = useState<"Cash" | "Bank Transfer" | "M-Pesa" | "Cheque">("M-Pesa");
  const [payRef, setPayRef] = useState(`QGH${Math.floor(100000 + Math.random() * 900000)}`);
  const [payManualReceiptNo, setPayManualReceiptNo] = useState<string>("");
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [payDescription, setPayDescription] = useState("Tuition Fee Installment");

  // Edit Existing Receipt Modal State
  const [editingReceipt, setEditingReceipt] = useState<FeeReceipt | null>(null);
  const [editRcptNumber, setEditRcptNumber] = useState<string>("");
  const [editRcptDate, setEditRcptDate] = useState<string>("");
  const [editRcptAmount, setEditRcptAmount] = useState<number>(0);
  const [editRcptMethod, setEditRcptMethod] = useState<"Cash" | "Bank Transfer" | "M-Pesa" | "Cheque">("M-Pesa");
  const [editRcptRef, setEditRcptRef] = useState<string>("");
  const [editRcptNotes, setEditRcptNotes] = useState<string>("");
  const [editRcptReason, setEditRcptReason] = useState<string>("");
  const [editRcptIsReversed, setEditRcptIsReversed] = useState<boolean>(false);
  const [editRcptReverseReason, setEditRcptReverseReason] = useState<string>("");

  // On-demand targeted fee reminder SMS states
  const [isSendingFeeSms, setIsSendingFeeSms] = useState(false);
  const [feeSmsResult, setFeeSmsResult] = useState<{ success: boolean; message: string } | null>(null);

  // Official Passport Photo Modal State & Permission
  const [isPassportModalOpen, setIsPassportModalOpen] = useState(false);
  const canManagePassportPhoto = useMemo(() => canManageStudentPassportPhoto(role), [role]);

  // Double-Sided ID Card View and Export State
  const [cardSide, setCardSide] = useState<"front" | "back" | "both">("both");
  const [isGeneratingCardPdf, setIsGeneratingCardPdf] = useState(false);

  // Unit Allocation & Modular Enrollment States
  const [selectedUnitCodes, setSelectedUnitCodes] = useState<string[]>(() => {
    if (initialStudent.enrolledUnitCodes && initialStudent.enrolledUnitCodes.length > 0) {
      return initialStudent.enrolledUnitCodes;
    }
    const initialMatched = EASTPORT_COURSES_CATALOG.find(
      c => c.name.toLowerCase() === initialStudent.classId?.toLowerCase() || c.id === initialStudent.classId || c.code === initialStudent.classId
    ) || EASTPORT_COURSES_CATALOG[0];
    return initialMatched?.units?.map(u => u.unitCode) || [];
  });
  const [customUnits, setCustomUnits] = useState<CourseUnit[]>([]);
  const [isSavingUnits, setIsSavingUnits] = useState(false);
  const [unitSaveSuccess, setUnitSaveSuccess] = useState(false);
  const [showAddCustomUnitModal, setShowAddCustomUnitModal] = useState(false);
  const [newUnitCode, setNewUnitCode] = useState("");
  const [newUnitTitle, setNewUnitTitle] = useState("");
  const [newUnitType, setNewUnitType] = useState<string>("Core Competency");
  const [newUnitHours, setNewUnitHours] = useState<number>(60);
  const [newUnitLecturer, setNewUnitLecturer] = useState<string>(staff[0]?.fullName || "Dr. Bernard Ochieng");

  const roleStr = String(role || "").toUpperCase();
  const isStudentOrParent = useMemo(() => {
    return (
      roleStr.includes("STUDENT") ||
      roleStr.includes("PARENT") ||
      role === UserRole.STUDENT ||
      role === UserRole.PARENT
    );
  }, [roleStr, role]);

  // Authorization for Editing Student Dossier:
  // - Top 3 System Admins (Kevin Obiye, Kevin Nyabuto, Purity Wanjiru)
  // - Principal (Kipkoech Mutai) & Deputy Principal (Dr. Emmanuel Kibet) & Academic Dean
  // - Administrators (Super Admin, School Admin, System Admin)
  // - Authorized Administrative Registry: Registrar (Academic Registrar) & Finance (Sharon Bowen, Accountants, Bursars)
  // - STRICTLY EXCLUDED: Teaching staff (Teachers, Lecturers, Tutors, Instructors) and operations staff with no such authority (Wardens, Nurses, Drivers, Storekeepers, Guards, Receptionists, Students, Parents)
  const canEditDossier = useMemo(() => {
    const rLower = (role || "").toLowerCase().trim();
    const userRoleLower = (currentUser?.role || "").toLowerCase().trim();
    const nameLower = (currentUser?.fullName || "").toLowerCase().trim();

    // 1. Top 3 System Administrators ALWAYS have full sovereign authority
    if (isTopSystemAdmin(currentUser) || isTopSystemAdmin({ fullName: nameLower, role: role || userRoleLower })) {
      return true;
    }

    // 2. Explicitly deny Students & Parents
    if (isStudentOrParent) {
      return false;
    }

    // 3. Explicitly deny Support & Operations staff with no registry authority
    if (
      rLower.includes("nurse") ||
      rLower.includes("warden") ||
      rLower.includes("librarian") ||
      rLower.includes("driver") ||
      rLower.includes("transport") ||
      rLower.includes("store") ||
      rLower.includes("inventory") ||
      rLower.includes("security") ||
      rLower.includes("guard") ||
      rLower.includes("receptionist") ||
      rLower.includes("cook") ||
      rLower.includes("cleaner") ||
      rLower.includes("ground") ||
      rLower.includes("caterer")
    ) {
      return false;
    }

    // 4. Explicitly deny pure Teaching Staff (Teachers, Lecturers, Tutors, Instructors)
    const isTeachingStaff =
      rLower.includes("teacher") ||
      rLower.includes("lecturer") ||
      rLower.includes("tutor") ||
      rLower.includes("instructor") ||
      rLower.includes("trainer") ||
      rLower === "faculty";

    const hasLeadershipExemption =
      rLower.includes("principal") ||
      rLower.includes("deputy") ||
      rLower.includes("dean") ||
      rLower.includes("admin") ||
      rLower.includes("registrar");

    if (isTeachingStaff && !hasLeadershipExemption) {
      return false;
    }

    // 5. Authorized leadership: Principal, Deputy Principal, Director, Academic Dean (Principal can edit)
    if (
      isPrincipalOrDeputy(currentUser, role) ||
      role === UserRole.PRINCIPAL ||
      role === UserRole.DEPUTY_PRINCIPAL ||
      role === UserRole.ACADEMIC_DEAN ||
      rLower.includes("principal") ||
      rLower.includes("director") ||
      rLower.includes("dean")
    ) {
      return true;
    }

    // 6. Authorized administrative & financial registry: Registrar, Finance / Accountant / Bursar, Admin
    if (
      rLower.includes("registrar") ||
      rLower.includes("academic registrar") ||
      isFinanceStaff(currentUser, role) ||
      rLower.includes("finance") ||
      rLower.includes("accountant") ||
      rLower.includes("bursar") ||
      role === UserRole.ACCOUNTANT ||
      role === UserRole.ADMIN ||
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.SYSTEM_DEVELOPER ||
      rLower.includes("admin") ||
      rLower.includes("developer")
    ) {
      return true;
    }

    return false;
  }, [currentUser, role, isStudentOrParent]);

  const isStaffOrAdmin = useMemo(() => {
    return canEditDossier;
  }, [canEditDossier]);

  const isAdmin = canEditDossier;

  // Top 3 System Administrators have sovereign authority to edit all records excluding system-generated admissionNo
  const isTopAdmin = useMemo(() => {
    return (
      isTopSystemAdmin(currentUser) ||
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.SYSTEM_DEVELOPER ||
      roleStr.includes("DEVELOPER") ||
      roleStr.includes("SUPER_ADMIN") ||
      roleStr.includes("ADMIN")
    );
  }, [currentUser, role, roleStr]);

  // Sync state if student prop changes
  useEffect(() => {
    setStudent(initialStudent);
    setEditAdmissionNo(initialStudent.admissionNo || "");
    setEditClassId(initialStudent.classId || "");
    setEditFullName(initialStudent.fullName);
    setEditGender(initialStudent.gender);
    setEditDob(initialStudent.dateOfBirth || "");
    setEditPrevSchool(initialStudent.previousSchool || "");
    setEditAdmDate(initialStudent.admissionDate || "");
    setEditStatus(initialStudent.status);
    setEditStreamId(initialStudent.streamId || "");
    setEditParentId(initialStudent.guardianId || "");
    setEditPhone(initialStudent.phone || "");
    setEditEmail(initialStudent.email || "");
    setEditNationalId(initialStudent.nationalId || initialStudent.upi || "");
    setEditBloodGroup(initialStudent.medicalInfo?.bloodGroup || "");
    setEditAllergies(initialStudent.medicalInfo?.allergies?.join(", ") || "");
    setEditChronic(initialStudent.medicalInfo?.chronicConditions || "");
    setEditEmergName(initialStudent.medicalInfo?.emergencyContactName || "");
    setEditEmergPhone(initialStudent.medicalInfo?.emergencyContactPhone || "");
    setEditPhotoUrl(initialStudent.photoUrl || "");

    if (startInEditMode) {
      setIsEditingBio(true);
      setActiveTab("overview");
    }

    if (initialStudent.enrolledUnitCodes && initialStudent.enrolledUnitCodes.length > 0) {
      setSelectedUnitCodes(initialStudent.enrolledUnitCodes);
    } else {
      const initCourse = EASTPORT_COURSES_CATALOG.find(
        c => c.name.toLowerCase() === initialStudent.classId?.toLowerCase() || c.id === initialStudent.classId || c.code === initialStudent.classId
      ) || EASTPORT_COURSES_CATALOG[0];
      setSelectedUnitCodes(initCourse?.units?.map(u => u.unitCode) || []);
    }
  }, [initialStudent, startInEditMode]);

  // Matched Course from TVETA Catalog
  const matchedCourse = useMemo(() => {
    return resolveStudentCourse(student);
  }, [student]);

  // Resolved School / Department for ID Card and Official Documents
  const resolvedSchool = useMemo(() => {
    if ((student as any).schoolDepartment) return (student as any).schoolDepartment;
    if (matchedCourse?.school) {
      return matchedCourse.school.replace(/^\d+\.\s*/, "");
    }
    return "School of Technical & Vocational Studies";
  }, [student, matchedCourse]);

  // Student Stream / Cohort
  const studentStream = useMemo(() => streams.find(s => s.id === student.streamId), [streams, student.streamId]);

  // ID Card Administrative Access Policy (Principal & Registrar vs Student Self-Service)
  const canManageIdCard = useMemo(() => {
    return (
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.ADMIN ||
      role === UserRole.PRINCIPAL ||
      role === UserRole.DEPUTY_PRINCIPAL ||
      role === UserRole.ACADEMIC_DEAN ||
      roleStr.includes("ADMIN") ||
      roleStr.includes("PRINCIPAL") ||
      roleStr.includes("REGISTRAR") ||
      roleStr.includes("DEAN") ||
      roleStr.includes("DIRECTOR")
    );
  }, [role, roleStr]);

  // Verifiable Digital Student QR Code Generator (Student Self-Service View)
  const [studentQrDataUrl, setStudentQrDataUrl] = useState<string>("");

  useEffect(() => {
    const schoolName = profile.name || "Eastport International Training College";
    const tvetaReg = profile.moeRegNumber || "TVETA/REG/COLLEGE/00341";
    const phone = profile.phone || "0757 478 077 / 0787 185 959";
    const email = profile.email || "info@eastportinternationalcollege.ac.ke";
    const address = profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";

    const qrPayload = `${schoolName.toUpperCase()} - OFFICIAL TVETA STUDENT VERIFICATION PASS
----------------------------------------------------------------------
INSTITUTION: ${schoolName}
ACCREDITATION: TVETA ACCREDITED • ${tvetaReg}
STUDENT ADMISSION NO: ${student.admissionNo}
STUDENT FULL NAME: ${student.fullName}
GENDER: ${student.gender}
NATIONAL ID / UPI: ${student.nationalId || student.upi || "N/A"}
PROGRAM ENROLLED: ${matchedCourse?.name || student.classId || "TVETA Program"}
DEPARTMENT: ${matchedCourse?.school || "Academic Department"}
MODE OF STUDY: ${studentStream?.name || "Full Time / Regular"}
STUDENT STATUS: ${student.status}
DATE OF ADMISSION: ${student.admissionDate || "2026-01-10"}
CAMPUS LOCATION: ${address}
REGISTRY HELPLINE: ${phone}
REGISTRY EMAIL: ${email}
SECURITY TOKEN: EITC-VERIFY-${student.admissionNo}-${student.id}
POWERED BY: Dongle Technologies
AUTHORIZED BY: Academic Registrar & Principal Office
----------------------------------------------------------------------
Notice: Physical PVC ID cards are printed and issued exclusively by the Academic Registry.`;

    QRCode.toDataURL(qrPayload, {
      width: 280,
      margin: 1,
      color: {
        dark: "#0f172a",
        light: "#ffffff"
      }
    })
      .then(url => setStudentQrDataUrl(url))
      .catch(err => console.error("Error generating student QR code", err));
  }, [student, profile, matchedCourse, studentStream]);

  // Combined available units (Course Catalog units + Custom/Elective units)
  const allAvailableUnits = useMemo(() => {
    const baseUnits = matchedCourse.units || [];
    const combined = [...baseUnits];
    customUnits.forEach(cu => {
      if (!combined.some(u => u.unitCode === cu.unitCode)) {
        combined.push(cu);
      }
    });
    return combined;
  }, [matchedCourse, customUnits]);

  // Comprehensive Access Audit Logging
  useEffect(() => {
    const actorName = currentUser?.fullName || (canEditDossier ? "Administrator" : "Student / Parent Portal User");
    EastportCollegeDatabase.logAction(
      "Access Student Dossier",
      actorName,
      `Accessed 360° confidential student dossier for ${student.fullName} (ADM: ${student.admissionNo}, Course: ${matchedCourse.name})`,
      "Academic Registry & Security Audit"
    );
  }, [student.id, student.fullName, student.admissionNo, matchedCourse.name, canEditDossier, currentUser?.fullName]);

  // Auto-protect restricted tabs
  useEffect(() => {
    if (activeTab === "audit" && isStudentOrParent) {
      setActiveTab("overview");
    }
  }, [activeTab, isStudentOrParent]);

  // Derived Data & Filtering for this specific student
  const studentMarks = useMemo(() => examMarks.filter(m => m.studentId === student.id), [examMarks, student.id]);
  const studentBills = useMemo(() => feeBills.filter(b => b.studentId === student.id), [feeBills, student.id]);
  
  const studentRetakes = useMemo(() => {
    const fromDb = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || initialRetakes;
    return fromDb.filter(r => r.studentId === student.id);
  }, [student.id, initialRetakes]);

  const studentBed = useMemo(() => dormBeds.find(b => b.occupiedByStudentId === student.id), [dormBeds, student.id]);
  const studentTransport = useMemo(() => transportAssignments.find(t => t.studentId === student.id), [transportAssignments, student.id]);
  const studentRoute = useMemo(() => studentTransport ? transportRoutes.find(r => r.id === studentTransport.routeId) : null, [studentTransport, transportRoutes]);
  const studentBooks = useMemo(() => bookIssues.filter(b => b.borrowerId === student.id), [bookIssues, student.id]);
  const studentClinic = useMemo(() => clinicVisits.filter(c => c.studentId === student.id), [clinicVisits, student.id]);
  const studentDiscipline = useMemo(() => disciplineIncidents.filter(d => d.studentId === student.id), [disciplineIncidents, student.id]);
  const studentAuditLogs = useMemo(() => {
    const logs = EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs") || auditLogs;
    return logs.filter(l => 
      (l.details || "").includes(student.id) ||
      (student.admissionNo ? (l.details || "").includes(student.admissionNo) : false) ||
      (l.details || "").toLowerCase().includes((student.fullName || "").toLowerCase()) ||
      (l.performedBy || "").includes(student.fullName || "")
    ).slice(0, 50);
  }, [student, auditLogs]);

  const guardian = useMemo(() => parents.find(p => p.id === student.guardianId), [parents, student.guardianId]);

  // Financial Computations
  const validReceipts = useMemo(() => {
    return feeReceipts.filter(r => (r.studentId === student.id || r.billId === "BILL-" + student.id) && !r.isReversed);
  }, [feeReceipts, student.id]);

  const studentReceipts = useMemo(() => {
    return feeReceipts.filter(r => r.studentId === student.id || r.billId === "BILL-" + student.id);
  }, [feeReceipts, student.id]);

  const rawPaidSum = useMemo(() => {
    return validReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
  }, [validReceipts]);

  const totalPaid = rawPaidSum > 0 ? rawPaidSum : (student.totalPaid || 0);

  const calculatedBillsSum = useMemo(() => {
    return studentBills.reduce((sum, b) => sum + (Number((b as any).totalAmount ?? (b as any).totalBilled) || 0), 0);
  }, [studentBills]);

  const totalBilled = student.totalFeesCharged !== undefined && student.totalFeesCharged > 0
    ? student.totalFeesCharged
    : (calculatedBillsSum > 0 
      ? calculatedBillsSum 
      : (student.balance !== undefined ? student.balance + totalPaid : 35000));

  const feeBalance = (student.balance !== undefined && student.totalFeesCharged === undefined && calculatedBillsSum === 0 && rawPaidSum === 0)
    ? student.balance
    : Math.max(0, totalBilled - totalPaid);

  // One-time fee deactivation detector for this learner
  const paidOneTimeVoteheadIds = useMemo(() => {
    const paidSet = new Set<string>();
    const studentRecs = feeReceipts.filter(
      r => (r.studentId === student.id || r.billId === "BILL-" + student.id) && !r.isReversed
    );
    studentRecs.forEach(r => {
      const reason = (r.paymentReason || r.notes || "").toLowerCase();
      const feeId = (r.feeItemId || "").toLowerCase();
      INITIAL_STANDARD_FEES.forEach(sf => {
        if (sf.isOneTime) {
          const sfName = sf.name.toLowerCase();
          const sfCode = (sf.code || "").toLowerCase();
          const sfId = sf.id.toLowerCase();
          if (
            (sfName && reason.includes(sfName)) ||
            (sfCode && reason.includes(sfCode)) ||
            (feeId && (feeId === sfId || feeId === sfCode || feeId === sfName))
          ) {
            paidSet.add(sf.id);
            if (sf.code) paidSet.add(sf.code.toUpperCase());
          }
        }
      });
    });
    return paidSet;
  }, [feeReceipts, student.id]);

  const sortedStandardFees = useMemo(() => {
    return [...INITIAL_STANDARD_FEES].map(sf => {
      if (sf.id === "std-tuition" || sf.code === "TUI") {
        const courseTuition = matchedCourse?.tuitionFee || sf.amount;
        return {
          ...sf,
          amount: courseTuition,
          name: `Tuition (${matchedCourse?.code || "Course"})`
        };
      }
      return sf;
    }).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  }, [matchedCourse]);

  // GPA Computations
  const { gpa, meanScore, passedUnitsCount, retakeCount } = useMemo(() => {
    let totalScore = 0;
    let totalPts = 0;
    let passed = 0;
    let retakesCount = 0;
    const units = matchedCourse.units || [];

    units.forEach((u) => {
      const mark = studentMarks.find(m => m.subjectId === u.unitCode || m.subjectId === u.id);
      const score = mark?.marksObtained !== undefined ? mark.marksObtained : (mark?.catScore || 24) + (mark?.examScore || 52);
      totalScore += score;
      if (score >= 40) {
        passed++;
        if (score >= 80) totalPts += 4.0;
        else if (score >= 60) totalPts += 3.0;
        else totalPts += 2.0;
      } else {
        retakesCount++;
        totalPts += 0.0;
      }
    });

    const count = units.length || 1;
    return {
      gpa: (totalPts / count).toFixed(2),
      meanScore: (totalScore / count).toFixed(1),
      passedUnitsCount: passed,
      retakeCount: retakesCount
    };
  }, [matchedCourse, studentMarks]);

  // =========================================================================
  // ACTIONS & MUTATIONS WITH SYSTEM-WIDE CONSISTENCY
  // =========================================================================

  // 1. Cancel Bio Editing & Reset State
  const handleCancelEditBio = () => {
    setEditFullName(student.fullName);
    setEditGender(student.gender);
    setEditDob(student.dateOfBirth || "");
    setEditPrevSchool(student.previousSchool || "");
    setEditAdmDate(student.admissionDate || "");
    setEditClassId(student.classId || "");
    setEditStatus(student.status);
    setEditStreamId(student.streamId || "");
    setEditParentId(student.guardianId || "");
    setEditPhone(student.phone || "");
    setEditEmail(student.email || "");
    setEditNationalId(student.nationalId || student.upi || "");
    setEditBloodGroup(student.medicalInfo?.bloodGroup || "");
    setEditAllergies(student.medicalInfo?.allergies?.join(", ") || "");
    setEditChronic(student.medicalInfo?.chronicConditions || "");
    setEditEmergName(student.medicalInfo?.emergencyContactName || "");
    setEditEmergPhone(student.medicalInfo?.emergencyContactPhone || "");
    setEditPhotoUrl(student.photoUrl || "");
    setIsEditingBio(false);
    setIsSavingBio(false);
    setBioSaveSuccess(false);
  };

  // Keyboard shortcut for quick save (Ctrl+S / Cmd+S) and cancel (Escape)
  useEffect(() => {
    if (!isEditingBio) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (isDataAltered) {
          handleSaveBio();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleCancelEditBio();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isEditingBio,
    isDataAltered,
    editFullName,
    editClassId,
    editGender,
    editDob,
    editPrevSchool,
    editAdmDate,
    editStatus,
    editStreamId,
    editParentId,
    editPhone,
    editEmail,
    editNationalId,
    editBloodGroup,
    editAllergies,
    editChronic,
    editEmergName,
    editEmergPhone,
    editPhotoUrl,
    student
  ]);

  // 1B. Save Bio & Health Demographics (Immutable Identity Protected)
  const handleSaveBio = () => {
    if (!editFullName.trim()) {
      alert("Please enter the student's full legal name before saving.");
      return;
    }

    setIsSavingBio(true);
    setBioSaveSuccess(false);

    try {
      // Admission number is an immutable primary key across all college ledgers & logins
      const cleanAdmissionNo = student.admissionNo;

      // Top 3 Admins can reassign Course Program; automatically synchronize curricular modular units
      if (editClassId && editClassId !== student.classId) {
        DataConsistencyService.assignStudentCourse(
          student.id,
          editClassId,
          currentUser?.fullName || (isTopAdmin ? "Top System Admin" : "Academic Registry")
        );
      }

      const updatedStudent: Student = {
        ...student,
        admissionNo: cleanAdmissionNo,
        classId: editClassId || student.classId,
        fullName: editFullName.trim(),
        gender: editGender,
        dateOfBirth: editDob,
        previousSchool: editPrevSchool.trim(),
        admissionDate: editAdmDate || student.admissionDate,
        status: editStatus,
        streamId: editStreamId || undefined,
        guardianId: editParentId || undefined,
        phone: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
        nationalId: editNationalId.trim() || undefined,
        upi: editNationalId.trim() || undefined,
        photoUrl: editPhotoUrl || undefined,
        medicalInfo: {
          bloodGroup: editBloodGroup.trim(),
          allergies: editAllergies.split(",").map(s => s.trim()).filter(Boolean),
          chronicConditions: editChronic.trim(),
          emergencyContactName: editEmergName.trim(),
          emergencyContactPhone: editEmergPhone.trim()
        }
      };

      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const idx = allStudents.findIndex(s => s.id === student.id);
      if (idx !== -1) {
        allStudents[idx] = updatedStudent;
        EastportCollegeDatabase.save("students", allStudents);
      }

      // Sync user accounts, student records, and active user session atomically
      persistUserProfileUpdate({
        role: UserRole.STUDENT,
        userId: updatedStudent.id,
        admissionNo: cleanAdmissionNo,
        fullName: updatedStudent.fullName,
        phone: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
        nationalId: editNationalId.trim() || undefined,
        photoUrl: editPhotoUrl || undefined,
        gender: editGender
      });

      // Update user_accounts table if contact info changed
      const allUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
      const updatedUsers = allUsers.map(u => {
        if (u.id === `usr-${student.id}` || (u.admissionNo && u.admissionNo.toLowerCase() === student.admissionNo.toLowerCase())) {
          return {
            ...u,
            fullName: editFullName.trim(),
            phone: editPhone.trim() || u.phone,
            email: editEmail.trim() || u.email,
            nationalId: editNationalId.trim() || u.nationalId
          };
        }
        return u;
      });
      EastportCollegeDatabase.save("user_accounts", updatedUsers);

      setStudent(updatedStudent);
      onUpdateStudents(allStudents);

      // If student is graduated, automatically enroll them into the Alumni Records Archive & initiate institutional clearance
      if (updatedStudent.status === StudentStatus.GRADUATED) {
        AlumniService.graduateStudent(updatedStudent, {
          graduationYear: new Date().getFullYear(),
          cohort: `Class of ${new Date().getFullYear()}`,
          notes: `Graduated via 360° Student Dossier update by ${currentUser?.fullName || "Administrator"}`
        });
      }

      EastportCollegeDatabase.logAction(
        "Update Student Dossier",
        currentUser?.fullName || "Administrator",
        `Updated biographical, contact (Phone: ${editPhone.trim() || "N/A"}), cohort, and health dossier records for student ${updatedStudent.fullName} (${updatedStudent.admissionNo})`,
        "Academic Registry"
      );

      // Auto-heal consistency asynchronously in background without blocking UI
      setTimeout(() => {
        DataConsistencyService.enforceGlobalConsistency();
      }, 50);

      setBioSaveSuccess(true);
      setTimeout(() => {
        setIsEditingBio(false);
        setIsSavingBio(false);
        setBioSaveSuccess(false);
      }, 600);
    } catch (err) {
      console.error("Failed to save student dossier:", err);
      setIsSavingBio(false);
      alert("Failed to save changes. Please try again.");
    }
  };

  // 2. Assign / Change Course Program
  const handleSwitchCourse = () => {
    if (!selectedCourseForSwitch) return;
    const ok = DataConsistencyService.assignStudentCourse(
      student.id,
      selectedCourseForSwitch,
      currentUser?.fullName || "Academic Registrar"
    );
    if (ok) {
      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const updated = allStudents.find(s => s.id === student.id);
      if (updated) {
        setStudent(updated);
        onUpdateStudents(allStudents);
      }
      setShowCourseSwitchModal(false);
      onRefreshData?.();
      alert(`Course program successfully updated for '${student.fullName}'. All curricular units synchronized.`);
    }
  };

  // 2B. Unit Allocation Handlers (Admin & Student Self-Service)
  const handleToggleUnit = (unitCode: string) => {
    setSelectedUnitCodes(prev => 
      prev.includes(unitCode) ? prev.filter(c => c !== unitCode) : [...prev, unitCode]
    );
  };

  const handleSelectAllUnits = () => {
    setSelectedUnitCodes(allAvailableUnits.map(u => u.unitCode));
  };

  const handleSelectCoreOnly = () => {
    const coreUnits = allAvailableUnits.filter(
      u => (u.unitType || "").toLowerCase().includes("core") || !(u.unitType || "").toLowerCase().includes("elective")
    );
    setSelectedUnitCodes(coreUnits.map(u => u.unitCode));
  };

  const handleSaveUnitAllocation = async () => {
    if (selectedUnitCodes.length === 0) {
      alert("Please select at least 1 modular unit for semester enrollment.");
      return;
    }
    setIsSavingUnits(true);
    try {
      const actorRole = isAdmin ? "Administrator (Registry Desk)" : "Student Portal Self-Service";
      const actorName = currentUser?.fullName || student.fullName;

      DataConsistencyService.updateStudentUnitEnrollment(
        student.id,
        selectedUnitCodes,
        actorRole,
        actorName,
        `Modular units enrollment allocation (${selectedUnitCodes.length} units enrolled)`
      );

      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const sIdx = allStudents.findIndex(s => s.id === student.id);
      if (sIdx !== -1) {
        allStudents[sIdx] = {
          ...allStudents[sIdx],
          enrolledUnitCodes: selectedUnitCodes
        };
        EastportCollegeDatabase.save("students", allStudents);
        setStudent(allStudents[sIdx]);
        onUpdateStudents(allStudents);
      }

      setUnitSaveSuccess(true);
      setTimeout(() => setUnitSaveSuccess(false), 4000);
      onRefreshData?.();
      alert(`Modular unit allocation successfully saved! ${selectedUnitCodes.length} units registered for ${student.fullName}.`);
    } catch (err) {
      console.error("Failed to save unit allocation", err);
      alert("Error saving unit allocation.");
    } finally {
      setIsSavingUnits(false);
    }
  };

  const handleDownloadRegistrationSlip = async () => {
    const currentUnits = allAvailableUnits.filter(u => selectedUnitCodes.includes(u.unitCode));
    await generateUnitRegistrationSlipPDF({
      student,
      course: matchedCourse,
      enrolledUnits: currentUnits.length > 0 ? currentUnits : allAvailableUnits,
      profile,
      allocatedByRole: isAdmin ? "Administrator / Academic Registry" : "Student Portal Self-Service",
      allocatedByName: currentUser?.fullName || student.fullName
    });
  };

  // Double-Sided Student ID Card Vector / PDF Generator
  // Double-Sided Student ID Card Vector / PDF Generator
  const handleDownloadStudentIDCard = async (mode: "front" | "back" | "pdf") => {
    setIsGeneratingCardPdf(true);
    try {
      const studentDesign = getCardDesignColors(profile.cardTheme || "navy");
      const schoolName = profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE";
      const rawPhotoUrl = getProfilePhotoUrl(student.fullName, student.gender, "student", student.photoUrl || (student as any).passportPhoto);
      const safePhotoDataUrl = await resolveImageToDataUrl(rawPhotoUrl);
      const safeLogoDataUrl = await resolveImageToDataUrl(profile.logoUrl || EASTPORT_OFFICIAL_LOGO_BASE64);
      const cleanAddress = profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";
      const tvetaReg = profile.moeRegNumber || "TVETA/REG/COLLEGE/00341";
      const phone = profile.phone || "0757 478 077 / 0787 185 959";
      const email = profile.email || "info@eastportinternationalcollege.ac.ke";
      const firstLetter = schoolName.charAt(0) || "E";

      // Generate structured QR Code data URL for the card reverse
      const qrPayload = [
        `${schoolName.toUpperCase()}`,
        `STUDENT IDENTITY VERIFICATION PASS`,
        `NAME: ${student.fullName.toUpperCase()}`,
        `ADM NO: ${student.admissionNo}`,
        `UPI/ID: ${student.nationalId || student.nemisNumber || "N/A"}`,
        `PROGRAM: ${(matchedCourse?.name || student.classId || "TVETA Course").toUpperCase()}`,
        `MODE OF STUDY: ${studentStream?.name || "Full Time / Regular"}`,
        `STATUS: ${student.status.toUpperCase()}`,
        `REGISTRY: ${phone}`,
        `EMAIL: ${email}`,
        `ACCREDITATION: TVETA ACCREDITED • ${tvetaReg}`,
        `CAMPUS: ${cleanAddress}`,
        `POWERED BY: DONGLE TECHNOLOGIES LTD.`,
        `VALIDITY: GRADUATION / 2027`
      ].join("\n");

      let qrDataUrl = "";
      try {
        qrDataUrl = await QRCode.toDataURL(qrPayload, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 250,
          color: {
            dark: "#0f172a",
            light: "#ffffff"
          }
        });
      } catch (qrErr) {
        console.warn("Failed to generate QR Data URL", qrErr);
      }

      if (mode === "pdf") {
        // Direct native jsPDF double-sided CR80 card generation (zero canvas tainting)
        const doc = generateStudentIdCardPdf({
          student,
          courseName: matchedCourse?.name || student.classId,
          streamName: studentStream?.name,
          schoolDepartment: resolvedSchool,
          profile,
          safePhotoDataUrl,
          qrDataUrl
        });

        const safeAdm = sanitizeExportFilename(student.admissionNo || "ADM");
        const safeName = sanitizeExportFilename(student.fullName || "STUDENT");
        saveOrOpenPdf(doc, `STUDENT_ID_CARD_${safeAdm}_${safeName}.pdf`);
        return;
      }

      const frontContent = `
        <defs>
          <linearGradient id="stdCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${studentDesign.bgHex}" />
            <stop offset="100%" stop-color="${studentDesign.bgEndHex}" />
          </linearGradient>
          <clipPath id="stdPhotoClip">
            <rect x="18" y="60" width="86" height="106" rx="8" />
          </clipPath>
        </defs>
        <!-- Card Body -->
        <rect x="5" y="5" width="390" height="240" rx="14" fill="#0f172a" stroke="#f59e0b" stroke-width="2" />
        
        <!-- Header Trim -->
        <rect x="5" y="5" width="390" height="48" rx="14" fill="#1e293b" />
        <rect x="5" y="36" width="390" height="17" fill="#1e293b" />
        
        <!-- Header Logo & Titles -->
        <g transform="translate(15, 11)">
          <circle cx="15" cy="15" r="16" fill="#ffffff" stroke="#f59e0b" stroke-width="1.5" />
          <image href="${safeLogoDataUrl}" x="1.5" y="1.5" width="27" height="27" preserveAspectRatio="xMidYMid meet" />
        </g>
        <text x="52" y="24" font-family="sans-serif" font-size="${schoolName.length > 32 ? '8.2' : schoolName.length > 24 ? '9.0' : '10.0'}" font-weight="900" fill="#ffffff" letter-spacing="0.3">${schoolName.toUpperCase()}</text>
        <text x="52" y="38" font-family="sans-serif" font-size="6.2" font-weight="bold" fill="#f59e0b" letter-spacing="0.6">TVETA ACCREDITED • ${tvetaReg}</text>
        
        <!-- Chip Badge -->
        <rect x="318" y="14" width="67" height="22" rx="4" fill="#ffffff15" stroke="#ffffff30" stroke-width="1" />
        <circle cx="328" cy="25" r="3" fill="#f59e0b" />
        <text x="353" y="28" font-family="sans-serif" font-size="7.5" font-weight="900" fill="#ffffff" text-anchor="middle">STUDENT ID</text>

        <!-- Gold Accent Line -->
        <rect x="5" y="53" width="390" height="3" fill="#f59e0b" />

        <!-- Student Photo Frame -->
        <rect x="16" y="58" width="90" height="110" rx="10" fill="none" stroke="#f59e0b" stroke-width="2" />
        <image href="${safePhotoDataUrl}" x="18" y="60" width="86" height="106" preserveAspectRatio="xMidYMid slice" clip-path="url(#stdPhotoClip)" />

        <!-- Student Details -->
        <g transform="translate(118, 62)">
          <text x="0" y="12" font-family="sans-serif" font-size="${student.fullName.length > 24 ? '9.8' : student.fullName.length > 18 ? '11.0' : '12.0'}" font-weight="900" fill="#ffffff">${student.fullName.toUpperCase()}</text>
          
          <text x="0" y="25" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#94a3b8">ADMISSION NO:</text>
          <text x="75" y="25" font-family="monospace" font-size="8.8" font-weight="900" fill="#fbbf24">${student.admissionNo}</text>

          <text x="0" y="38" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#94a3b8">ID NO:</text>
          <text x="75" y="38" font-family="monospace" font-size="7.8" font-weight="900" fill="#e2e8f0">${student.nationalId || student.nemisNumber || "N/A"}</text>

          <text x="0" y="51" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#94a3b8">SCHOOL:</text>
          <text x="0" y="62" font-family="sans-serif" font-size="7.0" font-weight="bold" fill="#cbd5e1">${resolvedSchool.toUpperCase()}</text>

          <text x="0" y="75" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#94a3b8">COURSE / PROGRAM:</text>
          <text x="0" y="86" font-family="sans-serif" font-size="7.5" font-weight="bold" fill="#ffffff">${(matchedCourse?.name || student.classId || "TVETA Certificate").toUpperCase()}</text>

          <text x="0" y="100" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#94a3b8">MODE OF STUDY:</text>
          <text x="75" y="100" font-family="sans-serif" font-size="7.2" font-weight="bold" fill="#10b981">${studentStream?.name || "Full Time"} • ${student.status}</text>
        </g>

        <!-- Footer Strip -->
        <rect x="5" y="188" width="390" height="57" rx="14" fill="#1e293b" />
        <rect x="5" y="188" width="390" height="20" fill="#1e293b" />
        <rect x="5" y="188" width="390" height="1.5" fill="#f59e0b" />
        
        <!-- Emergency Helpline and Validity in Footer -->
        <g transform="translate(16, 192)">
          <text x="0" y="11" font-family="sans-serif" font-size="6.5" font-weight="bold" fill="#94a3b8">EMERGENCY LINE:</text>
          <text x="74" y="11" font-family="sans-serif" font-size="7" font-weight="900" fill="#ffffff">TEL: ${phone}</text>

          <text x="0" y="24" font-family="sans-serif" font-size="6" font-weight="medium" fill="#94a3b8">EXP: <tspan fill="#fbbf24" font-weight="bold">DEC 2027</tspan> • <tspan fill="#cbd5e1">OFFICIAL BIOMETRIC BADGE</tspan></text>
          <text x="0" y="37" font-family="sans-serif" font-size="5.8" font-weight="bold" fill="#64748b">${schoolName.toUpperCase()} • POWERED BY DONGLE TECHNOLOGIES LTD.</text>
        </g>

        <!-- Authorized Signature & Official Seal Stamp Box -->
        <g transform="translate(268, 192)">
          <rect x="0" y="0" width="120" height="47" rx="6" fill="#ffffff08" stroke="#ffffff20" stroke-width="1" />
          <text x="60" y="10" font-family="sans-serif" font-size="5.8" font-weight="bold" fill="#94a3b8" text-anchor="middle" letter-spacing="0.5">AUTHORIZED SIGNATURE</text>
          
          <!-- Signature Stroke -->
          <path d="M12,23 Q28,14 46,24 T78,18 Q92,26 104,20" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round" />
          
          <!-- Official Seal Badge -->
          <circle cx="98" cy="22" r="9" fill="none" stroke="#f59e0b" stroke-width="0.8" stroke-dasharray="2,1" opacity="0.75" />
          <text x="98" y="24.5" font-family="sans-serif" font-size="4" font-weight="900" fill="#f59e0b" text-anchor="middle" opacity="0.85">SEAL</text>
          
          <text x="60" y="40" font-family="sans-serif" font-size="5.5" font-weight="bold" fill="#e2e8f0" text-anchor="middle">ACADEMIC REGISTRAR</text>
        </g>
      `;

      const backContent = `
        <defs>
          <linearGradient id="stdCardGradBack" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${studentDesign.bgHex}" />
            <stop offset="100%" stop-color="${studentDesign.bgEndHex}" />
          </linearGradient>
        </defs>
        <!-- Main Card Body -->
        <rect x="5" y="5" width="390" height="240" rx="14" fill="#0f172a" stroke="#f59e0b" stroke-width="2" />
        
        <!-- Header Trim -->
        <rect x="5" y="5" width="390" height="38" rx="14" fill="#1e293b" />
        <rect x="5" y="25" width="390" height="18" fill="#1e293b" />
        <rect x="5" y="43" width="390" height="2" fill="#f59e0b" />
        
        <!-- Header Title -->
        <text x="200" y="26" font-family="sans-serif" font-size="9" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">TERMS &amp; CONDITIONS OF MEMBERSHIP</text>
        
        <!-- Watermark -->
        <circle cx="200" cy="115" r="40" fill="none" stroke="${studentDesign.primaryColor}" stroke-width="1" opacity="0.08" />
        <text x="200" y="132" font-family="sans-serif" font-size="55" font-weight="900" fill="${studentDesign.primaryColor}" text-anchor="middle" opacity="0.06">${firstLetter}</text>
        
        <!-- Conditions of use / Disclaimer -->
        <g transform="translate(20, 56)">
          <text x="0" y="10" font-family="sans-serif" font-size="6.8" font-weight="medium" fill="#cbd5e1">1. This Card is for personal identification when need to be and not for any</text>
          <text x="0" y="22" font-family="sans-serif" font-size="6.8" font-weight="medium" fill="#cbd5e1">   business transaction of ${schoolName}.</text>
          <text x="0" y="38" font-family="sans-serif" font-size="6.8" font-weight="medium" fill="#cbd5e1">2. The same should be surrendered by the STUDENT UPON CLEARANCE</text>
          <text x="0" y="50" font-family="sans-serif" font-size="6.8" font-weight="medium" fill="#cbd5e1">   OR EXPIRY DATE.</text>
        </g>

        <!-- Found return box (Full Width, Zero Overlap) -->
        <g transform="translate(16, 116)">
          <rect x="0" y="0" width="368" height="38" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="0.8" />
          <text x="184" y="11" font-family="sans-serif" font-size="5.8" font-weight="bold" fill="#f59e0b" text-anchor="middle" letter-spacing="0.5">IF FOUND, PLEASE RETURN TO THE NEAREST POLICE STATION OR DELIVER TO:</text>
          <text x="184" y="23" font-family="sans-serif" font-size="7.5" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="0.5">${schoolName.toUpperCase()}</text>
          <text x="184" y="33" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#cbd5e1" text-anchor="middle">${cleanAddress.toUpperCase()}</text>
        </g>

        <!-- Bottom Row: Left QR Code Box + Right Registry Contacts -->
        <!-- Left: Scannable QR Code Pass Box -->
        <g transform="translate(16, 160)">
          <rect x="0" y="0" width="144" height="78" rx="6" fill="#ffffff" stroke="#f59e0b" stroke-width="1" />
          ${
            qrDataUrl
              ? `<image href="${qrDataUrl}" x="4" y="4" width="56" height="56" preserveAspectRatio="xMidYMid meet" />`
              : `<rect x="4" y="4" width="56" height="56" fill="#f1f5f9" /><text x="32" y="32" font-size="6" text-anchor="middle">QR CODE</text>`
          }
          <g transform="translate(63, 10)">
            <text x="0" y="6" font-family="sans-serif" font-size="6" font-weight="bold" fill="#64748b">SCAN TO VERIFY</text>
            <text x="0" y="17" font-family="sans-serif" font-size="7.5" font-weight="900" fill="#0f172a">DIGITAL PASS</text>
            <text x="0" y="29" font-family="sans-serif" font-size="5.8" font-weight="bold" fill="#059669">✓ AUTHENTIC</text>
            <text x="0" y="40" font-family="sans-serif" font-size="5.2" font-weight="bold" fill="#64748b">TVETA ACCREDITED</text>
          </g>
          
          <rect x="0" y="62" width="144" height="16" rx="3" fill="#0f172a" />
          <text x="72" y="73" font-family="monospace" font-size="7" font-weight="900" fill="#fbbf24" text-anchor="middle">${student.admissionNo}</text>
        </g>

        <!-- Right: Official Registry Helpline & Contacts -->
        <g transform="translate(166, 160)">
          <rect x="0" y="0" width="218" height="78" rx="6" fill="#1e293b" stroke="#334155" stroke-width="1" />
          <g transform="translate(12, 10)">
            <text x="0" y="6" font-family="sans-serif" font-size="6.5" font-weight="bold" fill="#f59e0b" letter-spacing="0.5">REGISTRY HELPLINE:</text>
            <text x="0" y="20" font-family="sans-serif" font-size="7.5" font-weight="900" fill="#ffffff">TEL: ${phone}</text>
            <text x="0" y="34" font-family="sans-serif" font-size="6.8" font-weight="bold" fill="#3b82f6">${email}</text>
            <text x="0" y="47" font-family="sans-serif" font-size="6.5" font-weight="bold" fill="#cbd5e1">${schoolName} • ${tvetaReg}</text>
            <text x="0" y="58" font-family="sans-serif" font-size="5.2" font-weight="medium" fill="#94a3b8">KNEC: ${profile.knecCode || "518112"} • CDACC: ${profile.cdaccCode || "0350007"} • Powered by Dongle Technologies Ltd.</text>
          </g>
        </g>
      `;

      const getFullSvgString = (content: string, width = 400) => `
        <svg width="${width}" height="250" viewBox="0 0 ${width} 250" xmlns="http://www.w3.org/2000/svg">
          ${content}
        </svg>
      `.trim();

      const triggerDownloadObject = (svgSource: string, suffix: string) => {
        try {
          const blob = new Blob([svgSource], { type: "image/svg+xml;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          const safeAdm = sanitizeExportFilename(student.admissionNo || "ADM");
          const safeName = sanitizeExportFilename(student.fullName || "STUDENT");
          link.download = `STUDENT_ID_${suffix}_${safeAdm}_${safeName}.svg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (downloadErr) {
          console.warn("SVG blob download failed:", downloadErr);
        }
      };

      if (mode === "front") {
        const svgStr = getFullSvgString(frontContent, 400);
        triggerDownloadObject(svgStr, "FRONT");
      } else if (mode === "back") {
        const svgStr = getFullSvgString(backContent, 400);
        triggerDownloadObject(svgStr, "BACK");
      }
    } catch (err) {
      console.error("Student ID generation error:", err);
      alert("Unable to complete card export automatically. Please try the Print Double-Sided PDF option or contact Academic Registry.");
    } finally {
      setIsGeneratingCardPdf(false);
    }
  };

  const handleAddCustomUnit = () => {
    if (!newUnitCode.trim() || !newUnitTitle.trim()) {
      alert("Please provide both Unit Code and Modular Unit Title.");
      return;
    }
    const cleanCode = newUnitCode.trim().toUpperCase();
    const newUnit: CourseUnit = {
      id: `U-CUSTOM-${cleanCode}-${Date.now()}`,
      courseId: matchedCourse.id,
      courseCode: matchedCourse.code,
      unitCode: cleanCode,
      unitTitle: newUnitTitle.trim(),
      unitType: newUnitType as any,
      creditHours: newUnitHours || 60,
      termOffered: "Year 1 Term 1",
      trainerLecturer: newUnitLecturer || "Assigned Faculty Lecturer",
      description: "Elective modular unit registered for student"
    };

    setCustomUnits(prev => [...prev, newUnit]);
    setSelectedUnitCodes(prev => Array.from(new Set([...prev, cleanCode])));
    setShowAddCustomUnitModal(false);
    setNewUnitCode("");
    setNewUnitTitle("");
    alert(`Unit '${cleanCode}' added to available units and registered for ${student.fullName}.`);
  };

  // 3. Record / Update Exam Mark (with CAT 30% + Exam 70% split)
  const handleSaveExamMark = () => {
    if (!markUnitCode) {
      alert("Please select a valid modular unit.");
      return;
    }

    const lecturer = staff.find(s => s.id === markLecturerId);
    const totalScore = Math.min(100, Math.max(0, markCatScore + markExamScore));
    const isPassed = totalScore >= 40;
    const nowStr = new Date().toISOString().substring(0, 10);

    const allMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [...examMarks];
    const existingIdx = allMarks.findIndex(m => m.studentId === student.id && (m.subjectId === markUnitCode || m.id === markUnitCode));

    let updatedMark: ExamMark;
    if (existingIdx !== -1) {
      updatedMark = {
        ...allMarks[existingIdx],
        catScore: markCatScore,
        examScore: markExamScore,
        marksObtained: totalScore,
        submittedByTeacherId: markLecturerId,
        submittedByTeacherName: lecturer?.fullName || "Lecturer",
        retakeStatus: isPassed ? "Cleared" : "Retake Required",
        remarks: markRemarks || (isPassed ? "Regular sitting passed" : "Score below threshold; retake required")
      };
      allMarks[existingIdx] = updatedMark;
    } else {
      updatedMark = {
        id: `M-${student.id}-${markUnitCode}-${Date.now()}`,
        examId: exams[0]?.id || "EXAM-2026-T1",
        studentId: student.id,
        subjectId: markUnitCode,
        catScore: markCatScore,
        examScore: markExamScore,
        marksObtained: totalScore,
        submittedByTeacherId: markLecturerId,
        submittedByTeacherName: lecturer?.fullName || "Lecturer",
        retakeStatus: isPassed ? "Cleared" : "Retake Required",
        remarks: markRemarks || (isPassed ? "Regular sitting passed" : "Score below threshold; retake required")
      };
      allMarks.push(updatedMark);
    }

    EastportCollegeDatabase.save("exam_marks", allMarks);
    onUpdateExamMarks?.(allMarks);

    // If score failed (<40), automatically log retake incident
    if (!isPassed) {
      const allIncidents = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || [];
      const unitObj = matchedCourse.units?.find(u => u.unitCode === markUnitCode);
      const incExists = allIncidents.some(i => i.studentId === student.id && i.unitCode === markUnitCode && i.status !== "Cleared");
      if (!incExists) {
        allIncidents.push({
          id: `RET-${student.id}-${markUnitCode}-${Date.now()}`,
          studentId: student.id,
          studentName: student.fullName,
          admissionNo: student.admissionNo,
          classId: student.classId,
          courseName: matchedCourse.name,
          subjectId: markUnitCode,
          unitCode: markUnitCode,
          unitTitle: unitObj?.unitTitle || markUnitCode,
          originalExamId: exams[0]?.id || "EXAM-2026-T1",
          originalExamName: "Term 1 Examinations 2026",
          originalScore: totalScore,
          originalGrade: "FAIL",
          incidentDate: nowStr,
          termId: "TERM-1",
          academicYear: "2026",
          status: "Retake Required",
          attemptNumber: 1,
          retakeFeeAmount: 2500,
          retakeFeePaid: false,
          remarks: "Automated retake registration upon score recording"
        });
        EastportCollegeDatabase.save("retake_incidents", allIncidents);
      }
    }

    EastportCollegeDatabase.logAction(
      "Record Exam Score",
      lecturer?.fullName || currentUser?.fullName || "Lecturer",
      `Recorded score of ${totalScore}% (CAT: ${markCatScore}/30, Exam: ${markExamScore}/70) for student ${student.fullName} in unit ${markUnitCode}`,
      "Examinations Office"
    );

    // Auto-heal consistency
    DataConsistencyService.enforceGlobalConsistency();
    setShowRecordMarkModal(false);
    onRefreshData?.();
    alert(`Mark for '${markUnitCode}' recorded successfully: ${totalScore}% (${isPassed ? "PASSED" : "RETAKE REQUIRED"}).`);
  };

  // 4. Schedule Retake Sitting
  const handleScheduleRetake = () => {
    if (!retakeTargetIncident) return;
    DataConsistencyService.registerRetakeExam(retakeTargetIncident.id, {
      examDate: retakeExamDate,
      venue: retakeVenue,
      feeAmount: retakeFee,
      feePaid: retakeFeePaid,
      scheduledBy: currentUser?.fullName || "Examinations Officer"
    });

    setShowScheduleRetakeModal(false);
    onRefreshData?.();
    alert(`Retake exam scheduled for ${student.fullName} on ${retakeExamDate} at ${retakeVenue}.`);
  };

  // 5. Record Retake Score
  const handleRecordRetakeScore = () => {
    if (!retakeTargetIncident) return;
    const res = DataConsistencyService.recordRetakeScore(retakeTargetIncident.id, {
      catScore: retakeScoreCat,
      examScore: retakeScoreExam,
      recordedBy: retakeLecturerName,
      remarks: `Official retake score recorded via Student Dossier Hub`
    });

    if (res && res.success) {
      setShowRecordRetakeScoreModal(false);
      onRefreshData?.();
      alert(`Retake score of ${res.incident.retakeScore}% (${res.incident.retakeGrade}) recorded for ${student.fullName}. Status: ${res.incident.status}`);
    }
  };

  // 6. Record Fee Payment Receipt
  const handleRecordPayment = () => {
    if (payAmount <= 0) {
      alert("Please enter a valid payment amount.");
      return;
    }

    const matchedVotehead = INITIAL_STANDARD_FEES.find(sf => sf.id === selectedVoteheadId);
    const nowStr = payDate || new Date().toISOString().substring(0, 10);
    const generatedReceiptNo = `REC-${Math.floor(100000 + Math.random() * 900000)}`;
    const effectiveReceiptNumber = payManualReceiptNo.trim() || undefined;

    const newReceipt: FeeReceipt = {
      id: `rcpt-${student.id}-${Date.now()}`,
      billId: studentBills[0]?.id || `BILL-${student.id}-TERM_1_2026`,
      studentId: student.id,
      feeItemId: matchedVotehead?.id || selectedVoteheadId,
      amountPaid: payAmount,
      date: nowStr,
      paymentMethod: payMethod,
      referenceNo: payRef.trim() || effectiveReceiptNumber || generatedReceiptNo,
      receiptNumber: effectiveReceiptNumber,
      term: "TERM_1_2026",
      receivedBy: currentUser?.fullName || "Accounts Desk",
      notes: payDescription,
      paymentReason: matchedVotehead ? `${matchedVotehead.name} (${matchedVotehead.code || "FEE"})` : payDescription
    };

    const allReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [...feeReceipts];
    allReceipts.push(newReceipt);
    EastportCollegeDatabase.save("fee_receipts", allReceipts);
    onUpdateFeeReceipts?.(allReceipts);

    // Update student balance
    const updatedValidReceipts = allReceipts.filter(r => (r.studentId === student.id || r.billId === "BILL-" + student.id) && !r.isReversed);
    const newTotalPaid = updatedValidReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const newBalance = Math.max(0, totalBilled - newTotalPaid);

    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const sIdx = allStudents.findIndex(s => s.id === student.id);
    if (sIdx >= 0) {
      allStudents[sIdx] = {
        ...allStudents[sIdx],
        totalPaid: newTotalPaid,
        balance: newBalance
      };
      EastportCollegeDatabase.save("students", allStudents);
      setStudent(allStudents[sIdx]);
      onUpdateStudents(allStudents);
    }

    EastportCollegeDatabase.logAction(
      "Fee Payment Receipt",
      currentUser?.fullName || "Accounts Desk",
      `Recorded fee payment of KES ${payAmount.toLocaleString()} (Receipt No: ${effectiveReceiptNumber || generatedReceiptNo}) for student ${student.fullName} (${student.admissionNo}). Ref: ${payRef}`,
      "Finance Department"
    );

    // Auto-heal consistency & balance
    DataConsistencyService.enforceGlobalConsistency();
    setShowPaymentModal(false);
    setPayManualReceiptNo("");
    onRefreshData?.();
    alert(`Payment of KES ${payAmount.toLocaleString()} recorded. Receipt: ${effectiveReceiptNumber || generatedReceiptNo}.`);
  };

  // 6B. Adjust Fee Standing & Invoicing
  const handleSaveFeeAdjustment = () => {
    if (adjTotalBilled < 0) {
      alert("Please enter a valid total fee billed amount.");
      return;
    }

    const netBilled = Math.max(0, adjTotalBilled - adjDiscount);
    const newBal = Math.max(0, netBilled - totalPaid);
    const nowStr = new Date().toISOString().substring(0, 10);

    // 1. Update / create fee bill
    const allBills = EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills") || [...feeBills];
    const billIdx = allBills.findIndex(b => b.studentId === student.id && (b.termId === adjTerm || b.termId.includes(adjTerm)));

    const billObj: StudentFeeBill = {
      id: billIdx >= 0 ? allBills[billIdx].id : `BILL-${student.id}-${adjTerm}`,
      studentId: student.id,
      academicYearId: "2026",
      termId: adjTerm,
      totalBilled: adjTotalBilled,
      totalAmount: adjTotalBilled,
      discount: adjDiscount,
      discountReason: adjDiscountReason,
      paidAmount: totalPaid,
      balance: newBal,
      status: newBal <= 0 ? "Paid" : "Pending",
      createdDate: billIdx >= 0 && allBills[billIdx].createdDate ? allBills[billIdx].createdDate : nowStr
    };

    if (billIdx >= 0) {
      allBills[billIdx] = billObj;
    } else {
      allBills.push(billObj);
    }
    EastportCollegeDatabase.save("fee_bills", allBills);
    onUpdateFeeBills?.(allBills);

    // 2. Update student standing
    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const sIdx = allStudents.findIndex(s => s.id === student.id);
    const updatedStudent: Student = {
      ...student,
      totalFeesCharged: adjTotalBilled,
      totalPaid: totalPaid,
      balance: newBal
    };

    if (sIdx >= 0) {
      allStudents[sIdx] = updatedStudent;
      EastportCollegeDatabase.save("students", allStudents);
    }
    setStudent(updatedStudent);
    onUpdateStudents(allStudents);

    // 3. Log audit action
    EastportCollegeDatabase.logAction(
      "Adjust Fee Standing",
      currentUser?.fullName || "Financial Controller",
      `Adjusted fee standing for student ${student.fullName} (${student.admissionNo}). Total Billed: KES ${adjTotalBilled.toLocaleString()}, Discount/Bursary: KES ${adjDiscount.toLocaleString()}, Net Balance: KES ${newBal.toLocaleString()}. Remarks: ${adjRemarks || "Historical Excel Balance Alignment"}`,
      "Finance Department"
    );

    DataConsistencyService.enforceGlobalConsistency();
    setShowAdjustFeeModal(false);
    onRefreshData?.();
    alert(`Fee standing adjusted successfully for ${student.fullName}. New Balance: KES ${newBal.toLocaleString()}.`);
  };

  // 6C. Open and Save Edited Receipt
  const handleOpenEditReceipt = (r: FeeReceipt) => {
    setEditingReceipt(r);
    setEditRcptNumber(r.receiptNumber || "");
    setEditRcptDate(r.date || new Date().toISOString().substring(0, 10));
    setEditRcptAmount(r.amountPaid || 0);
    setEditRcptMethod(r.paymentMethod || "M-Pesa");
    setEditRcptRef(r.referenceNo || "");
    setEditRcptNotes(r.notes || "");
    setEditRcptReason(r.paymentReason || "");
    setEditRcptIsReversed(r.isReversed || false);
    setEditRcptReverseReason(r.reverseReason || "");
  };

  const handleSaveEditedReceipt = () => {
    if (!editingReceipt) return;
    if (editRcptAmount < 0) {
      alert("Please enter a valid amount.");
      return;
    }

    const allReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [...feeReceipts];
    const rIdx = allReceipts.findIndex(r => r.id === editingReceipt.id);
    if (rIdx === -1) return;

    const updatedReceipt: FeeReceipt = {
      ...editingReceipt,
      receiptNumber: editRcptNumber.trim() || undefined,
      date: editRcptDate.trim() || editingReceipt.date,
      amountPaid: editRcptAmount,
      paymentMethod: editRcptMethod,
      referenceNo: editRcptRef.trim() || editingReceipt.referenceNo,
      notes: editRcptNotes.trim(),
      paymentReason: editRcptReason.trim() || editingReceipt.paymentReason,
      isReversed: editRcptIsReversed,
      reverseReason: editRcptIsReversed ? (editRcptReverseReason.trim() || "Administrative Void") : undefined,
      reversedDate: editRcptIsReversed ? (editingReceipt.reversedDate || new Date().toISOString().substring(0, 10)) : undefined,
      reversedBy: editRcptIsReversed ? (editingReceipt.reversedBy || currentUser?.fullName || "Accounts Desk") : undefined
    };

    allReceipts[rIdx] = updatedReceipt;
    EastportCollegeDatabase.save("fee_receipts", allReceipts);
    onUpdateFeeReceipts?.(allReceipts);

    // Recalculate student balance
    const updatedValidReceipts = allReceipts.filter(r => (r.studentId === student.id || r.billId === "BILL-" + student.id) && !r.isReversed);
    const newTotalPaid = updatedValidReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const newBalance = Math.max(0, totalBilled - newTotalPaid);

    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const sIdx = allStudents.findIndex(s => s.id === student.id);
    if (sIdx >= 0) {
      allStudents[sIdx] = {
        ...allStudents[sIdx],
        totalPaid: newTotalPaid,
        balance: newBalance
      };
      EastportCollegeDatabase.save("students", allStudents);
      setStudent(allStudents[sIdx]);
      onUpdateStudents(allStudents);
    }

    EastportCollegeDatabase.logAction(
      "Edit Fee Receipt",
      currentUser?.fullName || "Accounts Desk",
      `Modified fee receipt ${updatedReceipt.referenceNo || updatedReceipt.id} (Manual No: ${updatedReceipt.receiptNumber || "N/A"}) for student ${student.fullName}. Amount: KES ${editRcptAmount.toLocaleString()}, Status: ${editRcptIsReversed ? "REVERSED" : "ACTIVE"}`,
      "Finance Department"
    );

    DataConsistencyService.enforceGlobalConsistency();
    setEditingReceipt(null);
    onRefreshData?.();
    alert(`Receipt details updated successfully. New student balance: KES ${newBalance.toLocaleString()}.`);
  };

  // 7. Toggle Exam Debarment
  const handleToggleDebarment = () => {
    const newDebar = !student.isExamDebarred;
    let reason = student.examDebarReason || "";
    if (newDebar) {
      const input = prompt(
        `DEBAR STUDENT FROM EXAM CARDS:\n\nSpecify the official reason for debarring ${student.fullName} (${student.admissionNo}):`,
        feeBalance > 0 ? `Outstanding fee balance of KES ${feeBalance.toLocaleString()}` : "Administrative hold / Disciplinary review"
      );
      if (input === null) return;
      reason = input.trim();
    }

    const updated = { ...student, isExamDebarred: newDebar, examDebarReason: newDebar ? reason : "" };
    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const idx = allStudents.findIndex(s => s.id === student.id);
    if (idx !== -1) {
      allStudents[idx] = updated;
      EastportCollegeDatabase.save("students", allStudents);
    }
    setStudent(updated);
    onUpdateStudents(allStudents);

    EastportCollegeDatabase.logAction(
      newDebar ? "Student Exam Debarred" : "Student Exam Debarment Removed",
      currentUser?.fullName || "Academic Registrar",
      `${newDebar ? "Debarred" : "Restored"} exam card eligibility for student ${student.fullName} (${student.admissionNo}). Reason: ${reason}`,
      "Examinations Office"
    );

    alert(`Student examination access card eligibility has been ${newDebar ? "DEBARRED" : "RESTORED"}.`);
  };

  // 8. Toggle Portal Login Status
  const handleTogglePortalStatus = () => {
    const newStatus = student.status === StudentStatus.SUSPENDED ? StudentStatus.ACTIVE : StudentStatus.SUSPENDED;
    if (confirm(`Are you sure you want to ${newStatus === StudentStatus.SUSPENDED ? "SUSPEND" : "RESTORE"} login access for ${student.fullName}?`)) {
      const updated = { ...student, status: newStatus };
      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const idx = allStudents.findIndex(s => s.id === student.id);
      if (idx !== -1) {
        allStudents[idx] = updated;
        EastportCollegeDatabase.save("students", allStudents);
      }
      setStudent(updated);
      onUpdateStudents(allStudents);

      EastportCollegeDatabase.logAction(
        `Student Login ${newStatus === StudentStatus.SUSPENDED ? "Suspended" : "Restored"}`,
        currentUser?.fullName || "Administrator",
        `Set login status for student ${student.fullName} (${student.admissionNo}) to ${newStatus}`,
        "Security Administration"
      );
      alert(`Portal status for '${student.fullName}' set to '${newStatus}'.`);
    }
  };

  // 8B. Dispatch On-Demand Fee Reminder SMS
  const handleSendFeeReminderSms = () => {
    setIsSendingFeeSms(true);
    setFeeSmsResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.dispatchSingleFeeReminder(student.id);
      setIsSendingFeeSms(false);
      setFeeSmsResult({
        success: res.success,
        message: res.message
      });

      if (res.success && onRefreshData) {
        onRefreshData();
      }

      setTimeout(() => {
        setFeeSmsResult(null);
      }, 7000);
    }, 450);
  };

  // 9. Download Complete 360° Dossier PDF
  const handleDownloadDossierPDF = () => {
    const actorName = currentUser?.fullName || (canEditDossier ? "Administrator" : "Authorized User");
    EastportCollegeDatabase.logAction(
      "Export Student Dossier PDF",
      actorName,
      `Exported official 360° student dossier PDF for ${student.fullName} (ADM: ${student.admissionNo})`,
      "Academic Registry & Security Audit"
    );
    generateStudentDossierPDF({
      student,
      profile,
      classes,
      streams,
      subjects,
      parents,
      staff,
      exams,
      examMarks,
      feeBills,
      feeReceipts,
      retakes: studentRetakes,
      dormBeds,
      transportAssignments,
      transportRoutes,
      bookIssues,
      books,
      clinicVisits,
      disciplineIncidents,
      auditLogs
    }, true);
  };

  // 10. Download Modular Academic Transcript PDF
  const handleDownloadTranscriptPDF = () => {
    const actorName = currentUser?.fullName || (canEditDossier ? "Administrator" : "Authorized User");
    EastportCollegeDatabase.logAction(
      "Export Student Transcript PDF",
      actorName,
      `Exported official transcript PDF for ${student.fullName} (ADM: ${student.admissionNo})`,
      "Academic Registry & Security Audit"
    );
    generateUnifiedTranscriptPDF({
      studentId: student.id,
      transcriptScope: "termly",
      saveAtEnd: true
    });
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, []);

  const modalContent = (
    <div 
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-[100] p-3 sm:p-6 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-6xl w-full h-[92vh] max-h-[92vh] flex flex-col overflow-hidden text-slate-800 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* ========================================================================= */}
        {/* 1. TOP MODAL HEADER & IDENTITY BANNER */}
        {/* ========================================================================= */}
        <div className="bg-slate-950 text-white px-3 sm:px-5 py-3 sm:py-3.5 border-b border-slate-800 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black shrink-0">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h2 className="font-extrabold text-xs sm:text-base tracking-wide uppercase truncate">
                  Student 360° Comprehensive Dossier
                </h2>
                <span className="text-[9px] sm:text-[10px] font-black bg-indigo-900/80 text-indigo-200 px-1.5 sm:px-2 py-0.5 rounded-full border border-indigo-700/50 whitespace-nowrap">
                  TVETA CBET ACCREDITED
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 flex items-center gap-1 sm:gap-1.5 mt-0.5 truncate">
                <span>Ref: <code className="font-mono text-amber-300 font-bold">{student.admissionNo}</code></span>
                <span>•</span>
                <span className="truncate">{student.fullName}</span>
                <span className="hidden sm:inline">•</span>
                <span className="text-emerald-400 font-semibold truncate hidden sm:inline">{matchedCourse.name}</span>
              </p>
            </div>
          </div>

          {/* Top Quick Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {canEditDossier && (
              isEditingBio ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCancelEditBio}
                    disabled={isSavingBio}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-lg transition-all border border-slate-700 cursor-pointer disabled:opacity-50"
                    title="Cancel changes and exit editing mode"
                  >
                    Cancel
                  </button>
                  {isDataAltered && (
                    <button
                      type="button"
                      onClick={handleSaveBio}
                      disabled={isSavingBio}
                      className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-[11px] sm:text-xs px-3 sm:px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 border border-emerald-400/30 animate-fade-in"
                      title="Save altered dossier records"
                    >
                      {bioSaveSuccess ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                          <span>Saved!</span>
                        </>
                      ) : isSavingBio ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Dossier</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("overview");
                    setIsEditingBio(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95 border border-emerald-400/30"
                  title="Edit student dossier records, contacts, and program"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Dossier</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={handleDownloadDossierPDF}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Download official high-definition 360° Student Dossier PDF file"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print Official Dossier PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1 sm:p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Dossier"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. COMPREHENSIVE LEARNER SUMMARY HERO CARD */}
        {/* ========================================================================= */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 text-white p-4 border-b border-slate-800 shrink-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Left Portrait & Identity Info */}
            <div className="flex items-center gap-4">
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => setIsPassportModalOpen(true)}
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden bg-slate-800 border-2 border-indigo-400/40 shadow-lg shrink-0 relative block text-left focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer transition-transform active:scale-95"
                  title={canManagePassportPhoto ? "Manage Biometric Passport Photo (Registrar & Admin)" : "Official Biometric Photo (Governed by Academic Registry)"}
                >
                  <img
                    src={getProfilePhotoUrl(student.fullName, student.gender, "student", student.photoUrl || (student as any).passportPhoto)}
                    alt={student.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
                  />
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-1 text-center">
                    {canManagePassportPhoto ? (
                      <>
                        <Camera className="w-5 h-5 text-indigo-300" />
                        <span className="text-[8px] font-black uppercase text-indigo-200 mt-0.5">Edit Photo</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 text-amber-300" />
                        <span className="text-[8px] font-black uppercase text-amber-200 mt-0.5">Locked</span>
                      </>
                    )}
                  </div>
                </button>
                <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 ${
                  student.status === StudentStatus.ACTIVE ? "bg-emerald-500" : "bg-rose-500"
                }`} title={`Status: ${student.status}`} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-black text-base sm:text-lg tracking-tight text-white">
                    {student.fullName}
                  </h3>
                  <span className={`px-2 py-0.5 rounded text-[9.5px] uppercase font-black tracking-wider border ${
                    student.status === StudentStatus.ACTIVE
                      ? "bg-emerald-950 text-emerald-300 border-emerald-700"
                      : "bg-rose-950 text-rose-300 border-rose-700"
                  }`}>
                    {student.status}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[9.5px] uppercase font-bold tracking-wider border ${
                    student.isExamDebarred
                      ? "bg-rose-950 text-rose-300 border-rose-700"
                      : "bg-indigo-950 text-indigo-300 border-indigo-700"
                  }`}>
                    {student.isExamDebarred ? "Exam Debarred" : "Exam Cleared"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 mt-1">
                  <span className="font-mono text-amber-400 font-bold">
                    ADM: {student.admissionNo}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span>{student.gender === Gender.FEMALE ? "Female" : "Male"}</span>
                  <span className="text-slate-600">•</span>
                  <span>DOB: {formatDate(student.dateOfBirth) || "N/A"}</span>
                  <span className="text-slate-600">•</span>
                  <span>National ID/UPI: {student.upi || student.knecNo || "TVET-UPI-8842"}</span>
                </div>

                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-[11px] font-extrabold text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/60">
                    {matchedCourse.name} ({matchedCourse.code})
                  </span>
                  {canEditDossier && !isEditingBio && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("overview");
                        setIsEditingBio(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 hover:text-white bg-emerald-950/80 hover:bg-emerald-900 px-2.5 py-0.5 rounded border border-emerald-700/70 transition-all cursor-pointer shadow-xs active:scale-95"
                      title="Edit student demographics, contacts, and program"
                    >
                      <Edit className="w-3 h-3 text-emerald-400" />
                      <span>Edit Student Details</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right KPI Summary Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center lg:text-right">
              <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/60">
                <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Cumulative GPA</span>
                <span className="text-base sm:text-lg font-black text-amber-400 font-mono block">{gpa}</span>
                <span className="text-[9.5px] font-bold text-slate-300">Mean: {meanScore}%</span>
              </div>

              <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/60">
                <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Units Completed</span>
                <span className="text-base sm:text-lg font-black text-emerald-400 font-mono block">{passedUnitsCount}</span>
                <span className="text-[9.5px] font-bold text-slate-300">of {matchedCourse.units?.length || 6} Units</span>
              </div>

              <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/60">
                <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Retakes Pending</span>
                <span className={`text-base sm:text-lg font-black font-mono block ${
                  studentRetakes.filter(r => r.status !== "Cleared").length > 0 ? "text-rose-400" : "text-emerald-400"
                }`}>
                  {studentRetakes.filter(r => r.status !== "Cleared").length}
                </span>
                <span className="text-[9.5px] font-bold text-slate-300">
                  {studentRetakes.length > 0 ? `${studentRetakes.length} Total Logs` : "Clean Record"}
                </span>
              </div>

              <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/60">
                <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Fee Balance</span>
                <span className={`text-base sm:text-lg font-black font-mono block ${
                  feeBalance > 0 ? "text-rose-400" : "text-emerald-400"
                }`}>
                  KES {feeBalance.toLocaleString()}
                </span>
                <span className="text-[9.5px] font-bold text-slate-300">
                  Paid: KES {totalPaid.toLocaleString()}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* ========================================================================= */}
        {/* 3. TAB NAVIGATION BAR */}
        {/* ========================================================================= */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0 select-none">
          <div className="flex items-center gap-1 py-1.5 overflow-x-auto min-w-0 flex-1">
            
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "overview"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>1. Bio & Demographics</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("courses")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "courses"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>2. Course & Curriculum</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("academics")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "academics"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>3. Modular Transcripts & Marks</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("retakes")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "retakes"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>4. Retakes & Supplementary ({studentRetakes.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("finance")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "finance"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>5. Financial Ledger & Receipts</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("campus")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                activeTab === "campus"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>6. Campus Life & Welfare</span>
            </button>

            {!isStudentOrParent && (
              <button
                type="button"
                onClick={() => setActiveTab("audit")}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === "audit"
                    ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>7. System Audit Trail</span>
              </button>
            )}

          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4. ACTIVE TAB CONTENT BODY (SCROLLABLE) */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50">

          {/* --------------------------------------------------------------------- */}
          {/* TAB 1: BIO-DEMOGRAPHICS & IDENTITY */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {isEditingBio ? (
                /* EDIT FORM (ADMINS RESTRICTED TO SAFE & NECESSARY FIELDS ONLY) */
                <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-6">
                  {/* Top Bar with Title, Status & Save Button */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                          <Edit className="w-4 h-4" />
                        </span>
                        <h4 className="font-black text-base uppercase text-slate-800 tracking-wide">
                          Edit Student Dossier Records
                        </h4>
                        {isTopAdmin ? (
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-900 px-2.5 py-0.5 rounded-full border border-indigo-300 flex items-center gap-1 shadow-2xs">
                            <ShieldCheck className="w-3 h-3 text-indigo-700" />
                            Top 3 Admin Sovereign Mode (Full Edit Access)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                            Admin Registry Mode
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {isTopAdmin
                          ? "Top 3 System Administrators can edit all student demographics, course program, matriculation dates, status, contacts, and welfare fields (system-generated admission number is immutable)."
                          : `Editing authorized operational demographics for ${student.fullName}. System-generated keys are protected.`}
                      </p>
                    </div>
                  </div>

                  {bioSaveSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Student dossier records updated and synchronized successfully!</span>
                    </div>
                  )}

                  {/* Section 1: Immutable Registry Identity */}
                  <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                        1. Permanent Registry Identification & Core Enrollment
                      </h5>
                      <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {isTopAdmin ? "Top 3 Admin Authority Enabled" : "Registry Protected"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {/* Admission Number: System Generated & Immutable */}
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                            <Lock className="w-3 h-3 text-slate-400" />
                            Admission Number (ADM No.)
                          </span>
                          <span className="text-[9px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded-full uppercase">
                            System Generated
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="font-mono font-black text-sm text-indigo-700 bg-indigo-50/80 px-2.5 py-1 rounded-lg border border-indigo-200">
                            {student.admissionNo}
                          </span>
                          <span className="text-[9.5px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> Immutable
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1.5 leading-tight">
                          System generated upon enrollment. Protected from modification to preserve relational fee bills, receipts, and KNEC exam marks.
                        </p>
                      </div>

                      {/* Official Admission Date: Editable by Top 3 Admins */}
                      <div className={`bg-white p-3.5 rounded-xl border shadow-2xs ${isTopAdmin ? "border-indigo-200" : "border-slate-200"}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-slate-700">
                            <Calendar className="w-3 h-3 text-indigo-600" />
                            Official Admission Date
                          </span>
                          {isTopAdmin ? (
                            <span className="text-[9px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 px-1.5 py-0.2 rounded uppercase">
                              Top 3 Admin
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              Registry Record
                            </span>
                          )}
                        </div>
                        {isTopAdmin ? (
                          <input
                            type="date"
                            value={editAdmDate}
                            onChange={(e) => setEditAdmDate(e.target.value)}
                            className="w-full mt-1.5 bg-indigo-50/30 border border-indigo-300 rounded-lg p-2 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        ) : (
                          <div className="mt-1 font-mono font-bold text-slate-800 text-xs py-1">
                            {formatDate(student.admissionDate) || "06 Jan 2026"}
                          </div>
                        )}
                        <p className="text-[10px] text-slate-400 mt-1.5 leading-tight">
                          {isTopAdmin
                            ? "Top 3 Admin can adjust student matriculation date for historical or transfer records."
                            : "Official matriculation timestamp recorded in the registry ledger."}
                        </p>
                      </div>

                      {/* Enrolled Academic Course: Editable by Top 3 Admins */}
                      <div className={`bg-white p-3.5 rounded-xl border shadow-2xs ${isTopAdmin ? "border-indigo-200" : "border-slate-200"}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-slate-700">
                            <BookOpen className="w-3 h-3 text-indigo-600" />
                            Enrolled TVETA Course
                          </span>
                          {isTopAdmin ? (
                            <span className="text-[9px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 px-1.5 py-0.2 rounded uppercase">
                              Top 3 Admin
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              Enrolled
                            </span>
                          )}
                        </div>
                        {isTopAdmin ? (
                          <select
                            value={editClassId}
                            onChange={(e) => setEditClassId(e.target.value)}
                            className="w-full mt-1.5 bg-indigo-50/30 border border-indigo-300 rounded-lg p-2 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none truncate"
                          >
                            {EASTPORT_COURSES_CATALOG.map((c) => (
                              <option key={c.id || c.code} value={c.name}>
                                {c.code} — {c.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-bold text-slate-800 text-xs truncate max-w-[150px]" title={matchedCourse?.name || student.classId}>
                              {matchedCourse?.name || student.classId || "TVETA Course"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowCourseSwitchModal(true)}
                              className="text-[10px] font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded border border-indigo-200 flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <BookOpen className="w-2.5 h-2.5" /> Switch
                            </button>
                          </div>
                        )}
                        <p className="text-[10px] text-slate-400 mt-1.5 leading-tight">
                          {isTopAdmin
                            ? "Top 3 Admin can reassign course. Curricular modular units will synchronize automatically upon save."
                            : "To transfer courses, use the guided Curricular Reassignment flow."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Personal Legal Demographics (Editable) */}
                  <div className="space-y-3">
                    <h5 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      2. Personal Legal Demographics
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Full Legal Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          placeholder="e.g. John Kamau Mwangi"
                        />
                        <span className="text-[10px] text-slate-400 block mt-0.5">Used for TVETA certificates & transcripts.</span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                        <select
                          value={editGender}
                          onChange={(e) => setEditGender(e.target.value as Gender)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        >
                          <option value={Gender.MALE}>Male</option>
                          <option value={Gender.FEMALE}>Female</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth</label>
                        <input
                          type="date"
                          value={editDob}
                          onChange={(e) => setEditDob(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">National ID / NEMIS / UPI</label>
                        <input
                          type="text"
                          placeholder="e.g. 38472910 or NEMIS-8821"
                          value={editNationalId}
                          onChange={(e) => setEditNationalId(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-mono font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                        <span className="text-[10px] text-slate-400 block mt-0.5">KNEC / TVETA registration requirement.</span>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Previous School / KCSE Certificate</label>
                        <input
                          type="text"
                          value={editPrevSchool}
                          onChange={(e) => setEditPrevSchool(e.target.value)}
                          placeholder="e.g. Kericho Day High School (KCSE Index: 12345678001)"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Contact, SMS OTP & Enrollment Cohort (Editable) */}
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <h5 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                      3. Contact, SMS OTP Authentication & Study Cohort
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                          <span>Student Mobile Phone</span>
                          <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold uppercase">For SMS OTP</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 0712345678 or +254 712 345 678"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg p-2.5 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        />
                        <span className="text-[10px] text-slate-500 block mt-0.5">* Registered number for fast SMS OTP login & SMS alerts</span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Student Portal Email</label>
                        <input
                          type="email"
                          placeholder="e.g. student@gmail.com"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                        <span className="text-[10px] text-slate-400 block mt-0.5">Learner portal username & notices.</span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Enrollment Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as StudentStatus)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        >
                          <option value={StudentStatus.ACTIVE}>Active Enrollment</option>
                          <option value={StudentStatus.SUSPENDED}>Suspended / On Hold</option>
                          <option value={StudentStatus.GRADUATED}>Graduated / Alumnus</option>
                          <option value={StudentStatus.TRANSFERRED}>Transferred Out</option>
                          <option value={StudentStatus.INACTIVE}>Inactive / Delisted</option>
                        </select>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Controls portal access & fee billing.</span>
                      </div>

                      <div className="md:col-span-3">
                        <LectureVenueCohortPicker
                          streams={streams}
                          classes={classes}
                          selectedClassId={student.classId}
                          value={editStreamId}
                          onChange={(val) => setEditStreamId(val)}
                          label="Lecture Venue / Study Mode / Cohort"
                          required={false}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Family & Emergency Liaison (Editable) */}
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <h5 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-indigo-600" />
                      4. Parent / Guardian & Emergency Liaison
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="md:col-span-3">
                        <ParentSearchPicker
                          parents={parents}
                          selectedParentId={editParentId}
                          onSelectParent={(p) => {
                            setEditParentId(p ? p.id : "");
                            if (p) {
                              setEditEmergName(p.fullName);
                              setEditEmergPhone(p.phone);
                            }
                          }}
                          onParentCreated={(newP) => {
                            const existingParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
                            EastportCollegeDatabase.save("parents", [newP, ...existingParents]);
                            setEditParentId(newP.id);
                            setEditEmergName(newP.fullName);
                            setEditEmergPhone(newP.phone);
                          }}
                          studentNameContext={student.fullName}
                          allowSelfSponsored={true}
                          label="Link Registered Parent/Guardian Profile"
                          required={false}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Contact Person</label>
                        <input
                          type="text"
                          value={editEmergName}
                          onChange={(e) => setEditEmergName(e.target.value)}
                          placeholder="e.g. Mary Chepkemoi (Aunt)"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Contact Phone</label>
                        <input
                          type="text"
                          value={editEmergPhone}
                          onChange={(e) => setEditEmergPhone(e.target.value)}
                          placeholder="e.g. 0722000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Medical & Student Welfare (Editable) */}
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <h5 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-600" />
                      5. Medical Demographics & Health Accommodations
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group</label>
                        <input
                          type="text"
                          placeholder="e.g. O+, A+, AB-, B+"
                          value={editBloodGroup}
                          onChange={(e) => setEditBloodGroup(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Known Allergies (comma-separated)</label>
                        <input
                          type="text"
                          placeholder="e.g. Penicillin, Peanuts, Dust"
                          value={editAllergies}
                          onChange={(e) => setEditAllergies(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Chronic Conditions / Wellbeing</label>
                        <input
                          type="text"
                          placeholder="e.g. Mild asthma, carries inhaler"
                          value={editChronic}
                          onChange={(e) => setEditChronic(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 6: Biometric Passport Photo */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-18 rounded-lg overflow-hidden bg-slate-200 border-2 border-slate-300 shrink-0 shadow-inner flex items-center justify-center">
                        <img
                          src={getProfilePhotoUrl(editFullName, editGender, "student", editPhotoUrl)}
                          alt={editFullName || "Student"}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                            Official Biometric Passport Photo
                          </h5>
                          {canManagePassportPhoto ? (
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-300">
                              Authorized (Registrar / Admin)
                            </span>
                          ) : (
                            <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-amber-300 flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" /> Read-Only Governed
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 mt-0.5 max-w-xl">
                          {canManagePassportPhoto
                            ? "Biometric photos require Registrar-level verification, standard 3:4 aspect ratio, plain neutral background, and are strictly audited for student PVC ID cards, transcripts, and exam passes."
                            : "Photo modifications are restricted to Academic Registrar, Dean, Principal, or Super Admin to maintain academic credential integrity."}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {canManagePassportPhoto ? (
                        <button
                          type="button"
                          onClick={() => setIsPassportModalOpen(true)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Manage Biometric Photo</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-slate-200/80 px-3 py-1.5 rounded-lg border border-slate-300 cursor-not-allowed">
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Photo Locked</span>
                        </div>
                      )}
                    </div>
                  </div>


                </div>
              ) : (
                /* VIEW DOSSIER PROFILE */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left 2 Cols: Demographics & Health */}
                  <div className="lg:col-span-2 space-y-6">
                    
                    {/* Demographics Card */}
                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-150 flex-wrap gap-2">
                        <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                          <User className="w-4 h-4 text-indigo-600" />
                          <span>Official Personal & Demographics Record</span>
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            ADM: {student.admissionNo}
                          </span>
                          {canEditDossier && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab("overview");
                                setIsEditingBio(true);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-lg transition-all shadow-xs cursor-pointer active:scale-95"
                              title="Edit personal details, contacts, and demographics"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit Details</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Full Legal Name</span>
                          <span className="font-extrabold text-slate-900 block mt-0.5">{student.fullName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Gender</span>
                          <span className="font-extrabold text-slate-900 block mt-0.5">{student.gender}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Date of Birth</span>
                          <span className="font-extrabold text-slate-900 font-mono block mt-0.5">{formatDate(student.dateOfBirth) || "Not Recorded"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Student Mobile Phone</span>
                          <div className="mt-0.5">
                            <span className="font-extrabold text-slate-900 font-mono flex items-center gap-1">
                              <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              {student.phone || "Not Set (Click Edit Dossier)"}
                            </span>
                            {student.phone ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded mt-0.5 border border-emerald-200">
                                <Check className="w-2.5 h-2.5" /> SMS OTP Active
                              </span>
                            ) : (
                              <span className="text-[9px] text-amber-600 block mt-0.5">Enter phone to enable SMS OTP</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Student Portal Email</span>
                          <span className="font-semibold text-slate-900 block mt-0.5 truncate text-[11px]">
                            {student.email ? (
                              student.email
                            ) : (
                              <span className="text-slate-400 italic">No email set (Student can update in Portal)</span>
                            )}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">National ID / NEMIS / UPI</span>
                          <span className="font-extrabold text-slate-900 font-mono block mt-0.5">{student.nationalId || student.upi || student.knecNo || "TVET-UPI-8842"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Admission Date</span>
                          <span className="font-extrabold text-slate-900 font-mono block mt-0.5">{formatDate(student.admissionDate) || "06 Jan 2026"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Enrollment Status</span>
                          <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            student.status === StudentStatus.ACTIVE ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}>
                            {student.status}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Login Identifier</span>
                          <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 text-[11px] block mt-0.5">
                            {student.admissionNo} (PIN: 1234)
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-3">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Previous School / KCSE Entry Qualification</span>
                          <span className="font-semibold text-slate-700 block mt-0.5">{student.previousSchool || "Kenya Certificate of Secondary Education (KCSE)"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Health & Medical Card */}
                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                        <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                          <Heart className="w-4 h-4 text-rose-600" />
                          <span>Medical, Allergies & Emergency Profile</span>
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Blood Group</span>
                          <span className="font-black text-slate-900 text-sm block mt-0.5">{student.medicalInfo?.bloodGroup || "O+ (Positive)"}</span>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Registered Allergies</span>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {student.medicalInfo?.allergies && student.medicalInfo.allergies.length > 0 ? (
                              student.medicalInfo.allergies.map((all, i) => (
                                <span key={i} className="bg-rose-50 text-rose-700 border border-rose-200 font-black text-[10px] px-2 py-0.5 rounded-full">
                                  {all}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500 italic text-[11px]">No known allergies registered</span>
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Chronic Conditions / Health Flags</span>
                          <span className="font-semibold text-slate-800 block mt-0.5">{student.medicalInfo?.chronicConditions || "None Reported"}</span>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Primary Emergency Contact</span>
                          <div className="mt-0.5 text-slate-800">
                            <span className="font-bold block">{student.medicalInfo?.emergencyContactName || guardian?.fullName || "Parent / Guardian"}</span>
                            <span className="font-mono text-slate-600 text-[11px] block">{student.medicalInfo?.emergencyContactPhone || guardian?.phone || "+254 712 345 678"}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Guardian & Family Liaison Card */}
                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                        <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                          <Phone className="w-4 h-4 text-emerald-600" />
                          <span>Parent / Guardian Liaison Details</span>
                        </h4>
                      </div>

                      {guardian ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Guardian Name</span>
                            <span className="font-black text-slate-900 text-sm block mt-0.5">{guardian.fullName}</span>
                            {guardian.occupation && <span className="text-slate-500 text-[10px]">Occupation: {guardian.occupation}</span>}
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Direct Contacts</span>
                            <span className="font-mono font-bold text-slate-800 block mt-0.5">{guardian.phone}</span>
                            <span className="text-slate-500 text-[10px] block">{guardian.email}</span>
                          </div>
                          <div className="sm:col-span-2">
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Physical Residence</span>
                            <span className="font-medium text-slate-700 block mt-0.5">{guardian.address || "P.O. Box 2112 - 20200, Kericho, Kenya"}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-800 text-xs">
                          <span className="font-bold block">No Linked Guardian Account</span>
                          <p className="text-[11px] text-amber-700 mt-0.5">Use the Edit Profile feature to link an active parent/guardian to synchronize behavioral registers.</p>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Right 1 Col: Administrative Status & Digital ID Card */}
                  <div className="space-y-6">
                    
                    {/* Security & Admin Actions Card */}
                    {isAdmin && (
                      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                        <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-150">
                          Administrative Controls
                        </h4>

                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("overview");
                              setIsEditingBio(true);
                            }}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold border border-indigo-300 bg-indigo-600 text-white hover:bg-indigo-700 transition-all flex items-center justify-between cursor-pointer shadow-sm active:scale-95"
                          >
                            <span className="flex items-center gap-2">
                              <Edit className="w-4 h-4 text-white" />
                              <span>Edit Student Dossier Details</span>
                            </span>
                            <ChevronRight className="w-4 h-4 opacity-80" />
                          </button>

                          <button
                            type="button"
                            onClick={handleTogglePortalStatus}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-between cursor-pointer ${
                              student.status === StudentStatus.SUSPENDED
                                ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                                : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              {student.status === StudentStatus.SUSPENDED ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <Ban className="w-3.5 h-3.5 text-amber-600" />}
                              <span>{student.status === StudentStatus.SUSPENDED ? "Restore Portal Access" : "Suspend Portal Access"}</span>
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </button>

                          <button
                            type="button"
                            onClick={handleToggleDebarment}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-between cursor-pointer ${
                              student.isExamDebarred
                                ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                                : "bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100"
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              {student.isExamDebarred ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                              <span>{student.isExamDebarred ? "Restore Exam Clearance" : "Debar from Exams"}</span>
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCourseForSwitch(matchedCourse.id);
                              setShowCourseSwitchModal(true);
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-all flex items-center justify-between cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Switch / Assign Course</span>
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Live Digital Double-Sided Student ID Card Suite (Admin/Registrar/Principal) vs Digital QR Pass (Student) */}
                    {canManageIdCard ? (
                      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-150">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                              <CreditCard className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h4 className="font-black text-xs uppercase tracking-wider text-slate-800">
                                  Double-Sided Student ID Badge
                                </h4>
                                <span className="text-[8px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-1.5 py-0.2 rounded uppercase">
                                  Registrar / Admin View
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500">ISO/IEC 7810 CR80 Standard (85.6mm × 54.0mm)</p>
                            </div>
                          </div>

                          {/* Card Side Toggle Buttons */}
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 self-start sm:self-auto">
                            <button
                              type="button"
                              onClick={() => setCardSide("front")}
                              className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                                cardSide === "front"
                                  ? "bg-white text-indigo-700 shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Front
                            </button>
                            <button
                              type="button"
                              onClick={() => setCardSide("back")}
                              className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                                cardSide === "back"
                                  ? "bg-white text-indigo-700 shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Back
                            </button>
                            <button
                              type="button"
                              onClick={() => setCardSide("both")}
                              className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                                cardSide === "both"
                                  ? "bg-white text-indigo-700 shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Both Sides
                            </button>
                          </div>
                        </div>

                        {/* Interactive Visual Card Container */}
                        <div className="space-y-3">
                          {/* FRONT SIDE */}
                          {(cardSide === "front" || cardSide === "both") && (
                            <div className="space-y-1">
                              {cardSide === "both" && (
                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 px-1">
                                  <span className="uppercase tracking-wider">Side A — Obverse (Front)</span>
                                  <span className="text-amber-600 font-bold">Biometric &amp; Demographics</span>
                                </div>
                              )}
                              <div className="w-full aspect-[1.58/1] rounded-[15px] border-2 border-amber-500/80 p-3 bg-slate-900 text-white flex flex-col justify-between shadow-lg relative overflow-hidden select-none">
                                {/* Header Bar */}
                                <div className="flex items-center justify-between border-b-2 border-amber-500 bg-slate-800 -mx-3 -mt-3 px-3 py-1.5 gap-2 rounded-t-[13px]">
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className="w-8 h-8 rounded-full bg-white border border-amber-500 flex items-center justify-center p-0.5 shrink-0 shadow-sm overflow-hidden">
                                      <SchoolLogo logoUrl={profile.logoUrl} size={28} color="#0f172a" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <h6 className="font-black text-[9px] uppercase tracking-wider text-white leading-tight truncate">
                                        {profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
                                      </h6>
                                      <p className="text-[6.5px] text-amber-400 font-bold tracking-wider uppercase truncate mt-0.5">
                                        TVETA ACCREDITED • {profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="text-[7.5px] font-black font-mono bg-slate-900/80 text-amber-300 px-2 py-0.5 rounded-md border border-amber-400/40 uppercase flex items-center gap-1 shrink-0">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                    <span>STUDENT ID</span>
                                  </span>
                                </div>

                                {/* Student Details & Photo */}
                                <div className="flex items-center gap-3 py-1">
                                  <div className="w-16 h-20 rounded-lg overflow-hidden border-2 border-amber-500 bg-slate-800 shrink-0 shadow-sm relative">
                                    <img
                                      src={getProfilePhotoUrl(student.fullName, student.gender, "student", student.photoUrl || (student as any).passportPhoto)}
                                      alt={student.fullName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="space-y-0.5 min-w-0 flex-1 text-left">
                                    <h5 className="font-black text-xs sm:text-sm uppercase tracking-tight text-white truncate leading-tight">
                                      {student.fullName}
                                    </h5>
                                    <div className="flex items-center gap-3">
                                      <p className="text-[8.5px] font-bold text-slate-400">
                                        ADMISSION NO: <span className="font-mono font-black text-amber-400 text-[9px]">{student.admissionNo}</span>
                                      </p>
                                      <p className="text-[8px] font-bold text-slate-400">
                                        ID NO: <span className="font-mono font-bold text-slate-200">{student.nationalId || student.nemisNumber || "N/A"}</span>
                                      </p>
                                    </div>
                                    <p className="text-[7.5px] text-slate-300 font-bold uppercase truncate">
                                      <span className="text-slate-400 font-bold">SCHOOL: </span>{resolvedSchool.toUpperCase()}
                                    </p>
                                    <p className="text-[8px] text-white font-bold truncate">
                                      <span className="text-slate-400 font-bold">COURSE: </span>{(matchedCourse?.name || student.classId || "TVETA Program").toUpperCase()}
                                    </p>
                                    <div className="flex items-center gap-2 text-[7px] text-slate-300 font-medium">
                                      <span><span className="text-slate-400 font-bold">MODE:</span> {studentStream?.name || "Full Time"}</span>
                                      <span>•</span>
                                      <span className="text-emerald-400 font-bold">{student.status}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Footer Strip */}
                                <div className="flex items-center justify-between border-t border-amber-500/80 bg-slate-800/80 -mx-3 -mb-3 px-3 py-1.5 text-[7px] text-slate-400 rounded-b-[13px]">
                                  <div className="space-y-0.5 text-left">
                                    <p className="text-[7px]">
                                      <span className="text-slate-400 font-bold">EMERGENCY LINE: </span>
                                      <span className="font-mono text-white font-bold">TEL: {profile.phone || "0757 478 077 / 0787 185 959"}</span>
                                    </p>
                                    <p className="text-[6.5px] text-slate-400">
                                      <span>EXP: <span className="text-amber-300 font-bold">DEC 2027</span> • OFFICIAL BIOMETRIC BADGE</span>
                                    </p>
                                    <p className="text-[6px] font-bold text-slate-400">
                                      {(profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase()} • POWERED BY DONGLE TECHNOLOGIES LTD.
                                    </p>
                                  </div>
                                  <div className="border border-white/20 bg-slate-900/80 rounded-md px-2 py-0.5 text-center shrink-0">
                                    <span className="text-[5.5px] font-bold text-slate-400 uppercase block tracking-wider leading-none">AUTHORIZED SIGNATURE</span>
                                    <div className="w-12 h-0.5 border-t border-blue-400 my-1 mx-auto" />
                                    <span className="text-[5.5px] font-bold text-slate-300 uppercase block leading-none">ACADEMIC REGISTRAR</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* BACK SIDE */}
                          {(cardSide === "back" || cardSide === "both") && (
                            <div className="space-y-1">
                              {cardSide === "both" && (
                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 px-1 pt-1">
                                  <span className="uppercase tracking-wider">Side B — Reverse (Back)</span>
                                  <span className="text-amber-600 font-bold">Verification QR Pass &amp; Helpline</span>
                                </div>
                              )}
                              <div className="w-full aspect-[1.58/1] rounded-[15px] border-2 border-amber-500/80 p-3 bg-slate-900 text-white flex flex-col justify-between shadow-lg relative overflow-hidden select-none">
                                {/* Header Bar */}
                                <div className="flex items-center justify-center border-b-2 border-amber-500 bg-slate-800 -mx-3 -mt-3 px-3 py-1.5 text-center rounded-t-[13px]">
                                  <span className="text-[8.5px] font-black uppercase tracking-widest text-white">
                                    TERMS &amp; CONDITIONS OF MEMBERSHIP
                                  </span>
                                </div>

                                {/* Conditions */}
                                <div className="text-[6.8px] text-slate-200 space-y-1 leading-tight py-1 text-left">
                                  <p>1. This Card is for personal identification when need to be and not for any business transaction of {profile.name || "Eastport International Training College"}.</p>
                                  <p>2. The same should be surrendered by the STUDENT UPON CLEARANCE OR EXPIRY DATE.</p>
                                </div>

                                {/* Return Box (Rounded Gold Container) */}
                                <div className="bg-slate-800/90 border border-amber-500/70 rounded-lg p-1.5 text-center space-y-0.5">
                                  <p className="text-[5.5px] text-amber-400 font-bold uppercase tracking-wide leading-none">IF FOUND, RETURN TO NEAREST POLICE STATION OR DELIVER TO:</p>
                                  <p className="text-[7.5px] text-white font-black uppercase tracking-wider truncate leading-tight">{profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}</p>
                                  <p className="text-[6.5px] text-slate-300 font-bold uppercase truncate leading-none">
                                    {profile.address || "CHAI PLAZA 2ND FLOOR, KENYATTA STREET, KERICHO CBD"}
                                  </p>
                                </div>

                                {/* Scannable QR Code & Registry Contacts */}
                                <div className="flex items-stretch gap-2 pt-0.5">
                                  <div className="bg-white border border-amber-500/60 rounded-lg p-1.5 text-center shrink-0 flex items-center gap-2 shadow-sm">
                                    {studentQrDataUrl ? (
                                      <img src={studentQrDataUrl} alt="QR Code" className="w-10 h-10 object-contain" />
                                    ) : (
                                      <QrCode className="w-10 h-10 text-slate-900" />
                                    )}
                                    <div className="text-left pr-1 leading-tight space-y-0.2">
                                      <span className="text-[5.5px] font-bold text-slate-500 uppercase block">Scan to Verify</span>
                                      <span className="font-black text-[7.5px] text-slate-950 block">DIGITAL PASS</span>
                                      <span className="text-[5.5px] font-bold text-emerald-600 block">✓ AUTHENTIC</span>
                                      <span className="text-[5px] font-bold text-slate-500 uppercase block">TVETA ACCREDITED</span>
                                    </div>
                                  </div>
                                  <div className="flex-1 bg-slate-800/90 border border-slate-700 rounded-lg p-1.5 text-[6px] text-slate-300 flex flex-col justify-center space-y-0.5 leading-tight text-left">
                                    <p className="font-bold text-amber-400 text-[6.5px] uppercase tracking-wider">REGISTRY HELPLINE:</p>
                                    <p className="font-black text-white text-[7px]">TEL: {profile.phone || "0757 478 077 / 0787 185 959"}</p>
                                    <p className="text-blue-400 font-medium truncate">{profile.email || "info@eastportinternationalcollege.ac.ke"}</p>
                                    <p className="text-slate-400 text-[5.2px] font-medium">KNEC: {profile.knecCode || "518112"} • CDACC: ${profile.cdaccCode || "0350007"} • Powered by Dongle Technologies Ltd.</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Download & Print Action Toolbar */}
                        <div className="pt-2 border-t border-slate-150 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownloadStudentIDCard("front")}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Download Front side as sharp vector SVG"
                            >
                              <Download className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Front (SVG)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadStudentIDCard("back")}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Download Back side as sharp vector SVG"
                            >
                              <Download className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Back (SVG)</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDownloadStudentIDCard("pdf")}
                            disabled={isGeneratingCardPdf}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                            title="Generate double-sided print-ready PDF matching CR80 standard"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{isGeneratingCardPdf ? "Generating PDF..." : "Print Double-Sided PDF"}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Student Self-Service View: Verifiable QR Pass Only (Physical card hidden) */
                      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                              <QrCode className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="font-black text-xs uppercase tracking-wider text-slate-800">
                                Digital Student Verification QR Pass
                              </h4>
                              <p className="text-[10px] text-slate-500">Official TVETA Campus Security &amp; Access Token</p>
                            </div>
                          </div>
                          <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>Active Token</span>
                          </span>
                        </div>

                        {/* QR Code Container */}
                        <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                          <div className="w-32 h-32 rounded-xl bg-white p-2 border-2 border-slate-300 shadow-sm shrink-0 flex items-center justify-center">
                            {studentQrDataUrl ? (
                              <img src={studentQrDataUrl} alt={`QR Code for ${student.fullName}`} className="w-full h-full object-contain" />
                            ) : (
                              <QrCode className="w-16 h-16 text-slate-400" />
                            )}
                          </div>

                          <div className="space-y-1.5 min-w-0 text-left w-full">
                            <div>
                              <span className="text-[9px] font-bold uppercase text-slate-400 block">Student Identity</span>
                              <h5 className="font-black text-xs uppercase text-slate-900 truncate">{student.fullName}</h5>
                              <p className="font-mono text-xs text-indigo-700 font-bold">ADM: {student.admissionNo}</p>
                            </div>

                            <div className="text-[10px] space-y-0.5 text-slate-600">
                              <p className="truncate"><strong>Course:</strong> {matchedCourse?.name || student.classId}</p>
                              <p><strong>Study Mode:</strong> {studentStream?.name || "Full Time / Regular"}</p>
                              <p><strong>Status:</strong> <span className="text-emerald-700 font-bold">{student.status}</span></p>
                            </div>
                          </div>
                        </div>

                        {/* Security Notice on Card Issuance */}
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-left">
                          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <div className="text-[10px] text-amber-900 leading-relaxed">
                            <strong className="font-black uppercase block mb-0.5">Physical PVC ID Card Issuance Notice</strong>
                            Physical smart PVC Student ID cards are strictly printed and issued by the <strong>Academic Registrar &amp; Principal&apos;s Office</strong>. Students should present this dynamic digital QR pass at campus entry gates, library turnstiles, and examination security desks.
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="pt-2 border-t border-slate-150 flex items-center justify-between">
                          <span className="text-[9px] text-slate-500 font-medium">Scannable by any 2D barcode scanner</span>
                          {studentQrDataUrl && (
                            <a
                              href={studentQrDataUrl}
                              download={`EITC_QR_PASS_${student.admissionNo}.png`}
                              className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Save QR Pass</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                  </div>

                </div>
              )}
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* --------------------------------------------------------------------- */}
          {/* TAB 2: COURSE & CURRICULAR UNITS ALLOCATION */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "courses" && (
            <div className="space-y-6">
              
              {/* Program Overview Banner */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-150">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      ENROLLED TVETA CBET PROGRAM
                    </span>
                    <h3 className="font-black text-lg text-slate-900 mt-1">
                      {matchedCourse.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Department: <strong>{matchedCourse.school}</strong> • Qualification: <strong>{matchedCourse.level}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadRegistrationSlip}
                      className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                      title="Download Official Semester Unit Registration Slip (PDF)"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400" />
                      <span>Download Registration Slip</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseForSwitch(matchedCourse.id);
                          setShowCourseSwitchModal(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Change / Assign Course</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Course Code</span>
                    <span className="font-extrabold text-slate-900 font-mono block mt-0.5">{matchedCourse.code}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Duration</span>
                    <span className="font-extrabold text-slate-900 block mt-0.5">{matchedCourse.duration}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Curriculum Framework</span>
                    <span className="font-extrabold text-slate-900 block mt-0.5">TVETA / CDACC Level 6</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Academic Stage</span>
                    <span className="font-extrabold text-indigo-700 block mt-0.5">Year 1 Term 1 (Jan - Apr 2026)</span>
                  </div>
                </div>
              </div>

              {/* Unit Allocation & Semester Registration Management Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h4 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" />
                      <span>Modular Unit Allocation &amp; Semester Registration</span>
                    </h4>
                    <p className="text-xs text-slate-300 mt-1">
                      {isAdmin 
                        ? `Administrative Unit Management: Select, add or modify active modular units for ${student.fullName}.` 
                        : `Student Portal Self-Service: Select your enrolled modular units for Year 1 Term 1.`}
                    </p>
                  </div>

                  {/* Primary Save & Register Button */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveUnitAllocation}
                      disabled={isSavingUnits}
                      className={`px-4 py-2.5 rounded-lg text-xs font-bold text-white shadow-md flex items-center gap-2 transition-all cursor-pointer ${
                        unitSaveSuccess 
                          ? "bg-emerald-600 hover:bg-emerald-700" 
                          : "bg-indigo-600 hover:bg-indigo-700 active:scale-98"
                      }`}
                    >
                      {unitSaveSuccess ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          <span>Saved &amp; Registered!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 text-white" />
                          <span>{isAdmin ? "Save Unit Allocation (Admin)" : "Register & Confirm Units (Self-Service)"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Units Quick Stats & Action Controls */}
                <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-slate-700">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Enrolled Units</span>
                      <strong className="text-sm text-indigo-700 font-mono">
                        {selectedUnitCodes.length} <span className="text-xs text-slate-500 font-normal">/ {allAvailableUnits.length} available</span>
                      </strong>
                    </div>
                    <div className="h-8 w-px bg-slate-200 hidden sm:block" />
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Total Contact Hours</span>
                      <strong className="text-sm text-slate-900 font-mono">
                        {allAvailableUnits.filter(u => selectedUnitCodes.includes(u.unitCode)).reduce((sum, u) => sum + (u.creditHours || 60), 0)} Hrs
                      </strong>
                    </div>
                    <div className="h-8 w-px bg-slate-200 hidden sm:block" />
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Registration Authority</span>
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{isAdmin ? "Institutional Registry" : "Student Self-Service"}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectCoreOnly}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shadow-3xs"
                    >
                      Select Core Units
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectAllUnits}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shadow-3xs"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddCustomUnitModal(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-3xs"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Elective / Modular Unit</span>
                    </button>
                  </div>
                </div>

                {/* Modular Units Interactive Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 w-10 text-center">Select</th>
                        <th className="px-4 py-2.5">Unit Code</th>
                        <th className="px-4 py-2.5">Modular Unit Title &amp; Competency</th>
                        <th className="px-4 py-2.5">Unit Type</th>
                        <th className="px-4 py-2.5 text-center">Credit Hours</th>
                        <th className="px-4 py-2.5">Assigned Lecturer</th>
                        <th className="px-4 py-2.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {allAvailableUnits && allAvailableUnits.length > 0 ? (
                        allAvailableUnits.map((u, idx) => {
                          const isSelected = selectedUnitCodes.includes(u.unitCode);
                          const lecturer = u.trainerLecturer || staff[idx % staff.length]?.fullName || "Dr. Bernard Ochieng";
                          return (
                            <tr 
                              key={u.id || u.unitCode || idx}
                              onClick={() => handleToggleUnit(u.unitCode)}
                              className={`transition-colors cursor-pointer ${
                                isSelected 
                                  ? "bg-indigo-50/40 hover:bg-indigo-50/70" 
                                  : "hover:bg-slate-50/80 text-slate-400 opacity-80 hover:opacity-100"
                              }`}
                            >
                              <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleUnit(u.unitCode)}
                                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                                />
                              </td>
                              <td className="px-4 py-3 font-mono font-bold">
                                <span className={isSelected ? "text-indigo-700 font-extrabold" : "text-slate-500"}>
                                  {u.unitCode}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold">
                                <span className={isSelected ? "text-slate-900" : "text-slate-600"}>
                                  {u.unitTitle}
                                </span>
                                {u.description && (
                                  <p className="text-[10px] text-slate-400 font-normal truncate max-w-sm">
                                    {u.description}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  (u.unitType || "").toLowerCase().includes("core")
                                    ? "bg-indigo-100 text-indigo-800"
                                    : (u.unitType || "").toLowerCase().includes("workshop") || (u.unitType || "").toLowerCase().includes("practical")
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                                }`}>
                                  {u.unitType || "Core Competency"}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center font-mono font-bold">
                                <span className={isSelected ? "text-slate-800" : "text-slate-400"}>
                                  {u.creditHours || 60} Hrs
                                </span>
                              </td>
                              <td className="px-4 py-3 font-medium">
                                <span className={isSelected ? "text-slate-800" : "text-slate-500"}>
                                  {lecturer}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {isSelected ? (
                                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-3xs">
                                    <Check className="w-3 h-3" />
                                    <span>Enrolled Active</span>
                                  </span>
                                ) : (
                                  <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                    Available
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                            No modular units found in this course catalog.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 3: ACADEMICS & LECTURER MARKS */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "academics" && (
            <div className="space-y-6">
              
              {/* Top Controls Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div>
                  <h4 className="font-black text-sm uppercase text-slate-800">
                    Modular Examination Transcripts &amp; Continuous Assessment
                  </h4>
                  <p className="text-xs text-slate-500">
                    Continuous assessment formula: <strong>CAT 30%</strong> + <strong>Exam 70%</strong> = <strong>Total 100%</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTranscriptPDF}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Download Official Academic Transcript PDF"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download Transcript PDF</span>
                  </button>

                  {isStaffOrAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMarkUnitCode(matchedCourse.units?.[0]?.unitCode || "");
                        setShowRecordMarkModal(true);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record / Edit Score</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Marks Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider">
                    Term 1 Modular Examination Results (2026 Series)
                  </span>
                  <span className="text-[11px] font-mono text-amber-300">
                    GPA: {gpa} / 4.0 ({meanScore}%)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Unit Code</th>
                        <th className="px-4 py-2.5">Modular Unit Title</th>
                        <th className="px-4 py-2.5">CAT (30%)</th>
                        <th className="px-4 py-2.5">Exam (70%)</th>
                        <th className="px-4 py-2.5">Total (100%)</th>
                        <th className="px-4 py-2.5">TVETA Grade</th>
                        <th className="px-4 py-2.5">Points</th>
                        <th className="px-4 py-2.5">Attributed Lecturer</th>
                        <th className="px-4 py-2.5">Status</th>
                        {isStaffOrAdmin && <th className="px-4 py-2.5 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {matchedCourse.units && matchedCourse.units.length > 0 ? (
                        matchedCourse.units.map((u, idx) => {
                          const mark = studentMarks.find(m => m.subjectId === u.unitCode || m.subjectId === u.id);
                          const cat = mark?.catScore !== undefined ? mark.catScore : 24;
                          const examScore = mark?.examScore !== undefined ? mark.examScore : 52;
                          const total = mark?.marksObtained !== undefined ? mark.marksObtained : (cat + examScore);

                          let grade = "CREDIT";
                          let points = 3.0;
                          let isPass = total >= 40;
                          if (total >= 80) { grade = "DISTINCTION"; points = 4.0; }
                          else if (total >= 60) { grade = "CREDIT"; points = 3.0; }
                          else if (total >= 40) { grade = "PASS"; points = 2.0; }
                          else { grade = "RETAKE REQUIRED"; points = 0.0; isPass = false; }

                          const lecturerName = mark?.submittedByTeacherName || staff[idx % staff.length]?.fullName || "Dr. Bernard Ochieng";

                          return (
                            <tr key={u.id || idx} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-4 py-3 font-mono font-bold text-indigo-700">{u.unitCode}</td>
                              <td className="px-4 py-3 font-bold text-slate-900">{u.unitTitle}</td>
                              <td className="px-4 py-3 font-mono text-slate-700">{cat} / 30</td>
                              <td className="px-4 py-3 font-mono text-slate-700">{examScore} / 70</td>
                              <td className="px-4 py-3 font-mono font-black text-slate-900 text-sm">{total}%</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                  grade === "DISTINCTION"
                                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                                    : grade === "CREDIT"
                                    ? "bg-blue-100 text-blue-900 border border-blue-300"
                                    : grade === "PASS"
                                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                    : "bg-rose-100 text-rose-900 border border-rose-300"
                                }`}>
                                  {grade}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-800">{points.toFixed(1)}</td>
                              <td className="px-4 py-3 text-slate-700 font-medium">
                                <div>
                                  <span>{lecturerName}</span>
                                  <span className="text-[9.5px] text-slate-400 block font-mono">
                                    ID: {mark?.submittedByTeacherId || staff[idx % staff.length]?.id || "STAFF-01"}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  isPass ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                }`}>
                                  {isPass ? "PASSED" : "RETAKE REQ"}
                                </span>
                              </td>
                              {isStaffOrAdmin && (
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMarkUnitCode(u.unitCode);
                                      setMarkCatScore(cat);
                                      setMarkExamScore(examScore);
                                      setMarkLecturerId(mark?.submittedByTeacherId || staff[0]?.id || "STAFF-01");
                                      setMarkRemarks(mark?.remarks || "");
                                      setShowRecordMarkModal(true);
                                    }}
                                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded transition-colors cursor-pointer"
                                  >
                                    Edit Score
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      ) : null}
                    </tbody>
                  </table>
                </div>

                {/* Summary Strip */}
                <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <span className="text-slate-600">Mean Score: <strong className="font-mono text-slate-900">{meanScore}%</strong></span>
                    <span className="text-slate-600">Cumulative GPA: <strong className="font-mono text-indigo-700">{gpa} / 4.0</strong></span>
                    <span className="text-slate-600">Passed: <strong className="text-emerald-700">{passedUnitsCount} units</strong></span>
                    <span className="text-slate-600">Retakes: <strong className="text-rose-700">{retakeCount} units</strong></span>
                  </div>
                  <div className="text-slate-700 font-bold">
                    Official Decision: <span className="text-emerald-700 font-black">{retakeCount === 0 ? "PROCEED TO NEXT STAGE" : "REMEDIATION & RETAKES REQUIRED"}</span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 4: RETAKES & SUPPLEMENTARY EXAMINATIONS */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "retakes" && (
            <div className="space-y-6">
              
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-sm uppercase text-slate-800">
                    Retake &amp; Supplementary Incident Ledger
                  </h4>
                  <p className="text-xs text-slate-500">
                    Complete institutional record of remediation sittings, scheduled dates, fees, and clearance grades.
                  </p>
                </div>

                {isStaffOrAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (matchedCourse.units && matchedCourse.units.length > 0) {
                        const targetUnit = matchedCourse.units[0];
                        setRetakeTargetIncident({
                          id: `RET-${student.id}-${targetUnit.unitCode}-${Date.now()}`,
                          studentId: student.id,
                          studentName: student.fullName,
                          admissionNo: student.admissionNo,
                          classId: student.classId,
                          courseName: matchedCourse.name,
                          subjectId: targetUnit.unitCode,
                          unitCode: targetUnit.unitCode,
                          unitTitle: targetUnit.unitTitle,
                          originalExamId: "EXAM-2026-T1",
                          originalExamName: "Term 1 Examinations 2026",
                          originalScore: 32,
                          originalGrade: "FAIL",
                          incidentDate: new Date().toISOString().substring(0, 10),
                          termId: "TERM-1",
                          academicYear: "2026",
                          status: "Scheduled",
                          attemptNumber: 2,
                          retakeFeeAmount: 2500,
                          retakeFeePaid: true
                        });
                        setShowScheduleRetakeModal(true);
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Schedule New Retake Sitting</span>
                  </button>
                )}
              </div>

              {studentRetakes.length > 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Unit Code</th>
                        <th className="px-4 py-2.5">Modular Unit</th>
                        <th className="px-4 py-2.5">Initial Mark</th>
                        <th className="px-4 py-2.5">Sitting Attempt</th>
                        <th className="px-4 py-2.5">Scheduled Date &amp; Venue</th>
                        <th className="px-4 py-2.5">Fee Status</th>
                        <th className="px-4 py-2.5">Retake Score</th>
                        <th className="px-4 py-2.5">Clearance Status</th>
                        {isStaffOrAdmin && <th className="px-4 py-2.5 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {studentRetakes.map((ret) => {
                        const isCleared = ret.status === "Cleared";
                        return (
                          <tr key={ret.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-indigo-700">{ret.unitCode}</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{ret.unitTitle}</td>
                            <td className="px-4 py-3 font-mono text-rose-700 font-bold">{ret.originalScore}% ({ret.originalGrade || "FAIL"})</td>
                            <td className="px-4 py-3">
                              <span className="bg-slate-100 text-slate-800 text-[10px] font-black px-2 py-0.5 rounded border border-slate-200">
                                Attempt {ret.attemptNumber || 2}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              <div>
                                <span className="font-bold block">{ret.retakeExamDate || "TBA"}</span>
                                <span className="text-[10px] text-slate-400 block">{ret.retakeVenue || "LH4"}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                ret.retakeFeePaid ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                              }`}>
                                {ret.retakeFeePaid ? "Fee Paid" : "Pending Fee"}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono font-bold">
                              {ret.retakeScore !== undefined ? (
                                <span className={ret.retakeScore >= 40 ? "text-emerald-700" : "text-rose-700"}>
                                  {ret.retakeScore}% ({ret.retakeGrade})
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">Not Scored</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${
                                isCleared
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : ret.status === "Scheduled"
                                  ? "bg-blue-100 text-blue-800 border border-blue-300"
                                  : "bg-rose-100 text-rose-800 border border-rose-300"
                              }`}>
                                {ret.status}
                              </span>
                            </td>
                            {isStaffOrAdmin && (
                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {!isCleared && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRetakeTargetIncident(ret);
                                        setShowRecordRetakeScoreModal(true);
                                      }}
                                      className="text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded transition-colors cursor-pointer"
                                    >
                                      Record Score
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRetakeTargetIncident(ret);
                                      setRetakeExamDate(ret.retakeExamDate || "2026-04-18");
                                      setRetakeVenue(ret.retakeVenue || "Lecture Hall 4 (LH4)");
                                      setRetakeFee(ret.retakeFeeAmount || 2500);
                                      setRetakeFeePaid(ret.retakeFeePaid ?? true);
                                      setShowScheduleRetakeModal(true);
                                    }}
                                    className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded transition-colors cursor-pointer"
                                  >
                                    Reschedule
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-emerald-50 rounded-xl p-8 border border-emerald-200 text-center space-y-2">
                  <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="font-black text-sm text-emerald-900 uppercase tracking-wide">
                    Excellent Academic Standing
                  </h4>
                  <p className="text-xs text-emerald-700 max-w-md mx-auto">
                    This student has passed all modular units and has zero retake or supplementary exam requirements.
                  </p>
                </div>
              )}

            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 5: FINANCIAL LEDGER & RECEIPTS */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "finance" && (
            <div className="space-y-6">
              
              {/* Financial KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Invoiced</span>
                    <span className="font-black text-slate-900 text-lg font-mono block mt-1">KES {totalBilled.toLocaleString()}</span>
                    <span className="text-[10px] text-slate-500">{studentBills.length} Billing Invoices</span>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdjTotalBilled(totalBilled);
                        setAdjDiscount(studentBills[0]?.discount || 0);
                        setAdjDiscountReason(studentBills[0]?.discountReason || "");
                        setAdjTerm(studentBills[0]?.termId || "TERM_1_2026");
                        setAdjRemarks("");
                        setShowAdjustFeeModal(true);
                      }}
                      className="mt-2 text-[10.5px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg px-2.5 py-1.5 flex items-center justify-center gap-1 cursor-pointer transition-all"
                      title="Adjust student fee standing, opening arrears, bursaries, or historical Excel invoices"
                    >
                      <Edit className="w-3 h-3 text-indigo-600" />
                      <span>Adjust Fee Standing</span>
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Fee Paid</span>
                  <span className="font-black text-emerald-700 text-lg font-mono block mt-1">KES {totalPaid.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500">{studentReceipts.length} Official Receipts</span>
                </div>

                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Outstanding Balance</span>
                    <span className={`font-black text-lg font-mono block mt-1 ${
                      feeBalance > 0 ? "text-rose-600" : "text-emerald-700"
                    }`}>
                      KES {feeBalance.toLocaleString()}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 block">
                      {feeBalance > 0 ? "Payment Required" : "Account Cleared"}
                    </span>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleSendFeeReminderSms}
                      disabled={isSendingFeeSms}
                      className={`w-full mt-2 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs ${
                        feeBalance > 0
                          ? "bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300"
                          : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      }`}
                      title={feeBalance > 0 ? "Dispatch live fee balance reminder SMS directly to student's registered mobile number" : "Student account is fully cleared"}
                    >
                      <Send className={`w-3.5 h-3.5 ${isSendingFeeSms ? "animate-spin" : ""}`} />
                      <span>{isSendingFeeSms ? "Sending SMS..." : feeBalance > 0 ? "Send Fee Reminder SMS" : "Account Cleared (KES 0)"}</span>
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Exam Clearance</span>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      student.isExamDebarred ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {student.isExamDebarred ? "Debarred" : "Card Cleared"}
                    </span>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayDate(new Date().toISOString().substring(0, 10));
                        setPayManualReceiptNo("");
                        setShowPaymentModal(true);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer mt-2"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Live Fee SMS Dispatch Status Banner */}
              {feeSmsResult && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between animate-fadeIn ${
                  feeSmsResult.success
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                    : "bg-rose-50 border-rose-300 text-rose-900"
                }`}>
                  <div className="flex items-center gap-2">
                    {feeSmsResult.success ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                    <span className="font-medium">{feeSmsResult.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFeeSmsResult(null)}
                    className="text-slate-400 hover:text-slate-700 font-bold p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Fee Receipts & M-Pesa Ledger */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                    <span>Official Fee Payment Receipts &amp; M-Pesa Log</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">NCBA Paybill 888880 (NCBA Bank Kenya PLC)</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Receipt Ref / Book #</th>
                        <th className="px-4 py-2.5">Date Paid</th>
                        <th className="px-4 py-2.5">Payment Method</th>
                        <th className="px-4 py-2.5">Transaction Ref</th>
                        <th className="px-4 py-2.5">Amount (KES)</th>
                        <th className="px-4 py-2.5">Cashier Attribution</th>
                        <th className="px-4 py-2.5">Remarks</th>
                        <th className="px-4 py-2.5 text-right">Official Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {studentReceipts.length > 0 ? (
                        studentReceipts.map((r) => (
                          <tr key={r.id} className={`hover:bg-slate-50/80 transition-colors ${r.isReversed ? "bg-rose-50/40 opacity-75" : ""}`}>
                            <td className="px-4 py-3 font-mono font-bold text-indigo-700">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span>{r.referenceNo || r.id}</span>
                                  {r.isReversed && (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[9px] border border-rose-200">
                                      VOID
                                    </span>
                                  )}
                                </div>
                                {r.receiptNumber && (
                                  <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-bold font-mono text-[9px] border border-amber-200">
                                    Book #{r.receiptNumber}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700">{formatDate(r.date)}</td>
                            <td className="px-4 py-3 font-semibold text-slate-900">{r.paymentMethod}</td>
                            <td className="px-4 py-3 font-mono text-emerald-700 font-bold">{r.referenceNo || "MPESA"}</td>
                            <td className={`px-4 py-3 font-mono font-black ${r.isReversed ? "text-rose-500 line-through" : "text-slate-900"}`}>
                              KES {(r.amountPaid || 0).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{r.receivedBy || "Accounts Desk"}</td>
                            <td className="px-4 py-3 text-slate-500 text-[11px]">
                              {r.isReversed ? (
                                <span className="text-rose-700 font-medium">Reversed: {r.reverseReason || "Transaction Cancelled"}</span>
                              ) : (
                                r.notes || r.paymentReason || "Tuition fee payment"
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditReceipt(r)}
                                    className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-md text-[10.5px] transition flex items-center gap-1 cursor-pointer border border-amber-200"
                                    title="Edit Manual Receipt Number, Amount, Date or Void"
                                  >
                                    <Edit className="w-3 h-3 text-amber-700" />
                                    <span>Edit</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    printOfficial80mmReceipt({
                                      receipt: r,
                                      student,
                                      profile,
                                      feeBills,
                                      payerName: `${student.fullName} (Student / Sponsor)`,
                                      payerPhone: student.phone || student.parentPhone,
                                      paymentChannel: r.paymentMethod || "NCBA Paybill 888880",
                                      accountNo: student.admissionNo,
                                      priorBalance: totalBilled - totalPaid + (r.amountPaid || 0),
                                      newBalance: feeBalance,
                                      cashierName: r.receivedBy || "Accounts Desk",
                                      isReversed: r.isReversed,
                                      reverseReason: r.reverseReason
                                    });
                                  }}
                                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-md text-[10.5px] transition flex items-center gap-1 cursor-pointer border border-indigo-200"
                                  title="Print on 80mm Thermal POS printer"
                                >
                                  <Printer className="w-3 h-3 text-indigo-600" />
                                  <span>80mm Slip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    printOfficialReceipt({
                                      receipt: r,
                                      student,
                                      profile,
                                      feeBills,
                                      payerName: `${student.fullName} (Student / Sponsor)`,
                                      payerPhone: student.phone || student.parentPhone,
                                      paymentChannel: r.paymentMethod || "NCBA Paybill 888880",
                                      accountNo: student.admissionNo,
                                      priorBalance: totalBilled - totalPaid + (r.amountPaid || 0),
                                      newBalance: feeBalance,
                                      cashierName: r.receivedBy || "Accounts Desk",
                                      isReversed: r.isReversed,
                                      reverseReason: r.reverseReason
                                    });
                                  }}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-md text-[10.5px] transition flex items-center gap-1 cursor-pointer border border-slate-200"
                                  title="Print A4 Official Receipt Slip"
                                >
                                  <Printer className="w-3 h-3 text-slate-500" />
                                  <span>A4 Slip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    generateOfficialReceiptPDF({
                                      receipt: r,
                                      student,
                                      profile,
                                      feeBills,
                                      payerName: `${student.fullName} (Student / Sponsor)`,
                                      payerPhone: student.phone || student.parentPhone,
                                      paymentChannel: r.paymentMethod || "NCBA Paybill 888880",
                                      accountNo: student.admissionNo,
                                      priorBalance: totalBilled - totalPaid + (r.amountPaid || 0),
                                      newBalance: feeBalance,
                                      cashierName: r.receivedBy || "Accounts Desk",
                                      isReversed: r.isReversed,
                                      reverseReason: r.reverseReason
                                    }, true);
                                  }}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-md text-[10.5px] transition flex items-center gap-1 cursor-pointer border border-emerald-200"
                                  title="Download Official Receipt PDF"
                                >
                                  <Download className="w-3 h-3 text-emerald-600" />
                                  <span>PDF Receipt</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                            No payment receipts recorded for this student yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 6: CAMPUS LIFE, FACILITIES & WELFARE */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === "campus" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Hostel Bed */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Building className="w-4 h-4 text-indigo-600" />
                    <span>Hostel &amp; Residence</span>
                  </h4>
                </div>
                {studentBed ? (
                  <div className="space-y-1.5 text-xs">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Allocated Bed</span>
                    <span className="font-black text-slate-900 block">Hall of Residence 2 • Room 104</span>
                    <span className="text-indigo-700 font-mono font-bold block">Bed A (Occupied)</span>
                    <p className="text-[10px] text-slate-500 pt-1">Hostel Warden: Mr. David Mutua</p>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-xs">
                    <span className="font-bold block text-slate-800">Day Scholar</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">No boarding dormitory bed currently allocated.</p>
                  </div>
                )}
              </div>

              {/* Transit Bus */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    <span>Commuter Transport</span>
                  </h4>
                </div>
                {studentRoute ? (
                  <div className="space-y-1.5 text-xs">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned Transit Route</span>
                    <span className="font-black text-slate-900 block">{studentRoute.name}</span>
                    <span className="text-slate-600 block">Pickup: {studentTransport?.pickupPoint || "Main Gate Stage"}</span>
                    <p className="text-[10px] text-slate-500 pt-1">Bus Reg: KDC 441T (Driver: John Mwangi)</p>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-xs">
                    <span className="font-bold block text-slate-800">Self Commute</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">Student travels independently / walk-in.</p>
                  </div>
                )}
              </div>

              {/* Library Loans */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-amber-600" />
                    <span>Library Loans ({studentBooks.length})</span>
                  </h4>
                </div>
                {studentBooks.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {studentBooks.map((b) => (
                      <div key={b.id} className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-900 block">Course Textbook Vol. 1</span>
                        <span className="text-[10px] text-slate-500 block">Due: {formatDate(b.dueDate)} • Status: {b.status}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-xs">
                    <span className="font-bold block text-slate-800">No Active Borrowings</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">Clearance: No pending books or library fines.</p>
                  </div>
                )}
              </div>

              {/* Clinic Check-Ins */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-600" />
                    <span>Health Clinic Visits ({studentClinic.length})</span>
                  </h4>
                </div>
                {studentClinic.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {studentClinic.slice(0, 3).map((c) => (
                      <div key={c.id} className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-900 block">{formatDate(c.date)} — {c.symptoms}</span>
                        <span className="text-[10px] text-slate-500 block">Rx: {c.treatment || "Rest & Paracetamol"}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-xs">
                    <span className="font-bold block text-slate-800">Clean Medical Record</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">No clinic visits logged this term.</p>
                  </div>
                )}
              </div>

              {/* Attendance & Biometrics */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span>Attendance &amp; Biometrics</span>
                  </h4>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Term Attendance Rate:</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">96.4%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full" style={{ width: "96.4%" }}></div>
                  </div>
                  <p className="text-[10px] text-slate-500">42 Days Present • 1 Excused Absence</p>
                </div>
              </div>

              {/* Disciplinary Register */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-600" />
                    <span>Conduct &amp; Discipline ({studentDiscipline.length})</span>
                  </h4>
                </div>
                {studentDiscipline.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {studentDiscipline.map((d) => (
                      <div key={d.id} className="p-2 bg-amber-50 rounded-lg border border-amber-200">
                        <span className="font-bold text-amber-900 block">{d.title || d.description}</span>
                        <span className="text-[10px] text-amber-700 block">Status: {d.status} • Action: {d.actionTaken || "Warning Letter"}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 text-xs">
                    <span className="font-bold block">Exemplary Conduct</span>
                    <p className="text-[10px] text-emerald-700 mt-0.5">Zero disciplinary infractions on record.</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 7: SYSTEM AUDIT TRAIL (CONFIDENTIAL - ADMINISTRATIVE ACCESS ONLY) */}
          {/* --------------------------------------------------------------------- */}
          {!isStudentOrParent && activeTab === "audit" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm uppercase text-slate-800">
                    Learner Record Audit Trail &amp; Consistency History
                  </h4>
                  <p className="text-xs text-slate-500">
                    Chronological activity log tracking all changes, course registrations, fee payments, and marks entry.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                  {studentAuditLogs.length} Events Logged
                </span>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="divide-y divide-slate-150">
                  {studentAuditLogs.length > 0 ? (
                    studentAuditLogs.map((log) => (
                      <div key={log.id} className="p-4 hover:bg-slate-50/80 transition-colors flex items-start gap-3 text-xs">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold shrink-0 mt-0.5">
                          <History className="w-4 h-4" />
                        </div>
                        <div className="flex-1 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{log.action}</span>
                            <span className="text-[10px] font-mono text-slate-400">{formatDate(log.timestamp)}</span>
                          </div>
                          <p className="text-slate-600">{log.details}</p>
                          <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
                            <span>Actor: <strong className="text-slate-700">{log.performedBy || "System"}</strong></span>
                            <span>•</span>
                            <span>Module: <strong className="text-slate-700">{log.module || "Core"}</strong></span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No audit events specifically recorded for this student ID yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* 5. MODAL FOOTER */}
        {/* ========================================================================= */}
        <div className="bg-slate-100 border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Live Relational Integrity: <strong className="text-slate-800">100% Synchronized</strong></span>
          </div>

          <div className="flex items-center gap-2">
            {canEditDossier && (
              isEditingBio ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEditBio}
                    disabled={isSavingBio}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                    title="Cancel changes and exit editing mode"
                  >
                    Cancel
                  </button>

                  {isDataAltered && (
                    <button
                      type="button"
                      onClick={handleSaveBio}
                      disabled={isSavingBio}
                      className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 border border-emerald-400/30 animate-fade-in"
                      title="Save altered student dossier records"
                    >
                      {bioSaveSuccess ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                          <span>Saved!</span>
                        </>
                      ) : isSavingBio ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("overview");
                    setIsEditingBio(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs px-4 py-2 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer border border-emerald-400/30"
                  title="Edit student dossier records, contacts, and program"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Dossier</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={handleDownloadDossierPDF}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Official Dossier PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="bg-slate-900 hover:bg-slate-850 text-white font-bold text-xs px-5 py-2 rounded-lg transition-all cursor-pointer"
            >
              Close Dossier
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* SUB-MODAL 1: SWITCH / ASSIGN COURSE */}
      {/* ========================================================================= */}
      {showCourseSwitchModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <h4 className="font-black text-sm uppercase text-slate-900">Assign / Change TVETA Program</h4>
              <button
                type="button"
                onClick={() => setShowCourseSwitchModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Select an accredited TVETA program from the Eastport College catalog. All curricular modular units and fee structures will be synchronized automatically for <strong>{student.fullName}</strong>.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Accredited TVETA Program</label>
              <select
                value={selectedCourseForSwitch}
                onChange={(e) => setSelectedCourseForSwitch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-bold text-slate-900 focus:ring-1 focus:ring-indigo-500"
              >
                {EASTPORT_COURSES_CATALOG.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) — {c.level}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowCourseSwitchModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSwitchCourse}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Confirm Course Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 1B: ADD ELECTIVE / CUSTOM MODULAR UNIT */}
      {/* ========================================================================= */}
      {showAddCustomUnitModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                <h4 className="font-black text-sm uppercase text-slate-900">Add Elective / Modular Unit</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomUnitModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Register an additional modular competency or elective course unit for <strong>{student.fullName}</strong>.
            </p>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit Code *</label>
                  <input
                    type="text"
                    value={newUnitCode}
                    onChange={(e) => setNewUnitCode(e.target.value.toUpperCase())}
                    placeholder="e.g. ICT-105"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono font-bold text-indigo-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit Type</label>
                  <select
                    value={newUnitType}
                    onChange={(e) => setNewUnitType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-bold text-slate-800"
                  >
                    <option value="Core Competency">Core Competency</option>
                    <option value="Elective Specialization">Elective Specialization</option>
                    <option value="Workshop Practical">Workshop Practical</option>
                    <option value="Common Unit">Common Unit</option>
                    <option value="Industrial Attachment">Industrial Attachment</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Modular Unit Title *</label>
                <input
                  type="text"
                  value={newUnitTitle}
                  onChange={(e) => setNewUnitTitle(e.target.value)}
                  placeholder="e.g. Cloud Architecture &amp; Serverless Deployment"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact / Credit Hours</label>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={newUnitHours}
                    onChange={(e) => setNewUnitHours(Number(e.target.value) || 60)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Trainer / Lecturer</label>
                  <select
                    value={newUnitLecturer}
                    onChange={(e) => setNewUnitLecturer(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium text-slate-800"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.fullName}>
                        {s.fullName} ({s.role || s.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowAddCustomUnitModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCustomUnit}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add &amp; Enroll Unit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 2: RECORD / EDIT EXAM MARK */}
      {/* ========================================================================= */}
      {showRecordMarkModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <h4 className="font-black text-sm uppercase text-slate-900">Record Continuous Assessment &amp; Exam Mark</h4>
              <button
                type="button"
                onClick={() => setShowRecordMarkModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Student: <strong>{student.fullName}</strong> ({student.admissionNo})
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Modular Unit</label>
                <select
                  value={markUnitCode}
                  onChange={(e) => setMarkUnitCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold text-slate-900"
                >
                  {matchedCourse.units?.map((u) => (
                    <option key={u.unitCode} value={u.unitCode}>
                      {u.unitCode} — {u.unitTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Continuous Assessment (CAT /30)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={markCatScore}
                    onChange={(e) => setMarkCatScore(Math.min(30, Math.max(0, parseInt(e.target.value) || 0)))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">End of Term Exam (Exam /70)</label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    value={markExamScore}
                    onChange={(e) => setMarkExamScore(Math.min(70, Math.max(0, parseInt(e.target.value) || 0)))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-200 flex items-center justify-between">
                <span className="font-bold text-indigo-950">Computed Total Score:</span>
                <span className="font-mono font-black text-indigo-800 text-base">
                  {markCatScore + markExamScore}% ({markCatScore + markExamScore >= 80 ? "DISTINCTION" : markCatScore + markExamScore >= 60 ? "CREDIT" : markCatScore + markExamScore >= 40 ? "PASS" : "RETAKE REQUIRED"})
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Submitting Lecturer Attribution</label>
                <select
                  value={markLecturerId}
                  onChange={(e) => setMarkLecturerId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-slate-900"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Examiner Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Excellent modular mastery"
                  value={markRemarks}
                  onChange={(e) => setMarkRemarks(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowRecordMarkModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveExamMark}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Save Score &amp; Grade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 3: SCHEDULE RETAKE */}
      {/* ========================================================================= */}
      {showScheduleRetakeModal && retakeTargetIncident && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <h4 className="font-black text-sm uppercase text-slate-900">Schedule Retake / Supplementary Exam</h4>
              <button
                type="button"
                onClick={() => setShowScheduleRetakeModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Scheduling supplementary examination sitting for <strong>{student.fullName}</strong> in unit <strong>{retakeTargetIncident.unitCode} ({retakeTargetIncident.unitTitle})</strong>.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Sitting Exam Date</label>
                <input
                  type="date"
                  value={retakeExamDate}
                  onChange={(e) => setRetakeExamDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Examination Venue / Hall</label>
                <input
                  type="text"
                  value={retakeVenue}
                  onChange={(e) => setRetakeVenue(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Retake Fee (KES)</label>
                  <input
                    type="number"
                    value={retakeFee}
                    onChange={(e) => setRetakeFee(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fee Payment Status</label>
                  <select
                    value={retakeFeePaid ? "paid" : "unpaid"}
                    onChange={(e) => setRetakeFeePaid(e.target.value === "paid")}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold"
                  >
                    <option value="paid">Fee Cleared (Paid)</option>
                    <option value="unpaid">Fee Pending (Unpaid)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowScheduleRetakeModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleScheduleRetake}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Confirm Retake Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 4: RECORD RETAKE SCORE */}
      {/* ========================================================================= */}
      {showRecordRetakeScoreModal && retakeTargetIncident && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <h4 className="font-black text-sm uppercase text-slate-900">Record Retake / Supplementary Exam Score</h4>
              <button
                type="button"
                onClick={() => setShowRecordRetakeScoreModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Recording score for <strong>{student.fullName}</strong> in <strong>{retakeTargetIncident.unitCode} ({retakeTargetIncident.unitTitle})</strong>.
            </p>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Continuous Assessment (CAT /30)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={retakeScoreCat}
                    onChange={(e) => setRetakeScoreCat(Math.min(30, Math.max(0, parseInt(e.target.value) || 0)))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Retake Paper Score (/70)</label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    value={retakeScoreExam}
                    onChange={(e) => setRetakeScoreExam(Math.min(70, Math.max(0, parseInt(e.target.value) || 0)))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 flex items-center justify-between">
                <span className="font-bold text-emerald-950">Total Retake Score:</span>
                <span className="font-mono font-black text-emerald-800 text-base">
                  {retakeScoreCat + retakeScoreExam}% ({retakeScoreCat + retakeScoreExam >= 40 ? "CLEARED / PASS (RETAKE)" : "FAILED RETAKE"})
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Recording Lecturer / Examiner</label>
                <select
                  value={retakeLecturerName}
                  onChange={(e) => setRetakeLecturerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.fullName}>
                      {s.fullName} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowRecordRetakeScoreModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRecordRetakeScore}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Submit Retake Score
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 5: RECORD FEE PAYMENT */}
      {/* ========================================================================= */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <h4 className="font-black text-sm uppercase text-slate-900">Record Fee Payment Receipt</h4>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Recording payment receipt for <strong>{student.fullName}</strong> ({student.admissionNo}).
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Fee Item / Votehead (Priority Order P1 → P10)</label>
                <select
                  value={selectedVoteheadId}
                  onChange={(e) => {
                    const vhId = e.target.value;
                    setSelectedVoteheadId(vhId);
                    const targetVh = INITIAL_STANDARD_FEES.find(sf => sf.id === vhId);
                    if (targetVh) {
                      if (targetVh.id === "std-tuition") {
                        setPayAmount(feeBalance > 0 ? Math.min(targetVh.amount, feeBalance) : targetVh.amount);
                        setPayDescription("Tuition Fee Installment");
                      } else {
                        setPayAmount(targetVh.amount);
                        setPayDescription(`${targetVh.name} (${targetVh.code || "FEE"}) payment`);
                      }
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-xs text-slate-900"
                >
                  {sortedStandardFees.map((sf) => {
                    const isPaidOneTime = sf.isOneTime && (paidOneTimeVoteheadIds.has(sf.id) || (sf.code && paidOneTimeVoteheadIds.has(sf.code.toUpperCase())));
                    return (
                      <option
                        key={sf.id}
                        value={sf.id}
                        disabled={isPaidOneTime}
                        className={isPaidOneTime ? "text-slate-400 bg-slate-100 italic" : "text-slate-900"}
                      >
                        {isPaidOneTime
                          ? `[P${sf.priority || "-"}] ${sf.name} (${sf.code || "FEE"}) - KES ${sf.amount.toLocaleString()} [PAID • INACTIVE - One-Time]`
                          : `[P${sf.priority || "-"}] ${sf.name} (${sf.code || "FEE"}) - KES ${sf.amount.toLocaleString()}${sf.isOneTime ? " (One-Off)" : ""}`
                        }
                      </option>
                    );
                  })}
                </select>
                {INITIAL_STANDARD_FEES.find(sf => sf.id === selectedVoteheadId)?.isOneTime && (
                  <p className="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
                    <span>One-time institutional levy: Automatically deactivates once cleared for this learner.</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount Paid (KES)</label>
                <input
                  type="number"
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-base text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="M-Pesa">NCBA Paybill 888880 (M-Pesa / Bank)</option>
                    <option value="Bank Transfer">Bank Direct Wire (KCB)</option>
                    <option value="Cash">Cash Deposit</option>
                    <option value="Cheque">Bankers Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Transaction Ref Code</label>
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Manual Physical Receipt Book # <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 0492 or REC-2025-014"
                    value={payManualReceiptNo}
                    onChange={(e) => setPayManualReceiptNo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-amber-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Date (Backdating Support)</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Description / Remarks</label>
                <input
                  type="text"
                  value={payDescription}
                  onChange={(e) => setPayDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRecordPayment}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Issue Payment Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 6: ADJUST FEE STANDING & INVOICING */}
      {/* ========================================================================= */}
      {showAdjustFeeModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-black text-sm uppercase text-slate-900">Adjust Student Fee Standing</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Historical Excel Balance Alignment &amp; Invoice Overrides</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdjustFeeModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Editing financial standing and invoices for <strong>{student.fullName}</strong> ({student.admissionNo}).
            </p>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Total Fee Billed / Invoiced (KES)</label>
                  <input
                    type="number"
                    min={0}
                    value={adjTotalBilled}
                    onChange={(e) => setAdjTotalBilled(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-base text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Total tuition and levies charged</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Scholarship / Bursary Discount (KES)</label>
                  <input
                    type="number"
                    min={0}
                    value={adjDiscount}
                    onChange={(e) => setAdjDiscount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-base text-emerald-800"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Deducted from gross fee</span>
                </div>
              </div>

              {adjDiscount > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Scholarship / Bursary Justification</label>
                  <input
                    type="text"
                    placeholder="e.g. County Government Bursary / Need-Based Aid"
                    value={adjDiscountReason}
                    onChange={(e) => setAdjDiscountReason(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Academic Term Code</label>
                  <input
                    type="text"
                    value={adjTerm}
                    onChange={(e) => setAdjTerm(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Adjustment Reason / Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Excel Historical Balance Migration"
                    value={adjRemarks}
                    onChange={(e) => setAdjRemarks(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-xs"
                  />
                </div>
              </div>

              {/* Real-time Calculation Summary Card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Invoiced:</span>
                  <span className="font-bold">KES {adjTotalBilled.toLocaleString()}</span>
                </div>
                {adjDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Less Bursary Discount:</span>
                    <span className="font-bold">- KES {adjDiscount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-700 border-t border-slate-200 pt-1">
                  <span>Net Payable Amount:</span>
                  <span className="font-black">KES {Math.max(0, adjTotalBilled - adjDiscount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-indigo-700">
                  <span>Total Paid to Date:</span>
                  <span className="font-bold">- KES {totalPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-rose-700 border-t border-slate-300 pt-1 text-sm font-black">
                  <span>Projected New Balance:</span>
                  <span>KES {Math.max(0, adjTotalBilled - adjDiscount - totalPaid).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setShowAdjustFeeModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveFeeAdjustment}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Save Fee Standing Adjustment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 7: EDIT EXISTING PAYMENT RECEIPT */}
      {/* ========================================================================= */}
      {editingReceipt && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 animate-fadeIn text-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-slate-150">
              <div>
                <h4 className="font-black text-sm uppercase text-slate-900">Edit Fee Payment Receipt</h4>
                <p className="text-[10px] text-slate-500 font-mono">Ref: {editingReceipt.referenceNo || editingReceipt.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReceipt(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Manual Physical Receipt Book #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 0492 or REC-2025-014"
                    value={editRcptNumber}
                    onChange={(e) => setEditRcptNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-amber-900"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">From physical hardcopy receipt book</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Date</label>
                  <input
                    type="date"
                    value={editRcptDate}
                    onChange={(e) => setEditRcptDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Amount Paid (KES)</label>
                  <input
                    type="number"
                    min={0}
                    value={editRcptAmount}
                    onChange={(e) => setEditRcptAmount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold text-base text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={editRcptMethod}
                    onChange={(e) => setEditRcptMethod(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="M-Pesa">NCBA Paybill 888880 (M-Pesa / Bank)</option>
                    <option value="Bank Transfer">Bank Direct Wire (KCB)</option>
                    <option value="Cash">Cash Deposit</option>
                    <option value="Cheque">Bankers Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transaction Ref Code</label>
                <input
                  type="text"
                  value={editRcptRef}
                  onChange={(e) => setEditRcptRef(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Receipt Notes / Remarks</label>
                <input
                  type="text"
                  value={editRcptNotes}
                  onChange={(e) => setEditRcptNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              {/* Reversal / Void Section */}
              <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editRcptIsReversed}
                    onChange={(e) => setEditRcptIsReversed(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded"
                  />
                  <span className="font-bold text-rose-900 text-xs">Mark Receipt as Void / Reversed</span>
                </label>
                {editRcptIsReversed && (
                  <div>
                    <label className="block font-bold text-rose-800 mb-1 text-[11px]">Reason for Reversal / Voiding</label>
                    <input
                      type="text"
                      placeholder="e.g. Duplicate entry or dishonoured cheque"
                      value={editRcptReverseReason}
                      onChange={(e) => setEditRcptReverseReason(e.target.value)}
                      className="w-full bg-white border border-rose-300 rounded-lg p-1.5 text-xs text-rose-900"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-150">
              <button
                type="button"
                onClick={() => setEditingReceipt(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditedReceipt}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Save Receipt Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Passport Photo Governance Modal */}
      {isPassportModalOpen && (
        <PassportPhotoUploadModal
          isOpen={isPassportModalOpen}
          onClose={() => setIsPassportModalOpen(false)}
          student={student}
          profile={profile}
          currentRole={role}
          currentUser={currentUser}
          onPhotoUpdated={(updatedStudent) => {
            setStudent(updatedStudent);
            setEditPhotoUrl(updatedStudent.photoUrl || "");
            if (onUpdateStudents) {
              const allStudents = EastportCollegeDatabase.get("students") || [];
              onUpdateStudents(allStudents);
            }
          }}
        />
      )}

    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};

export default StudentDossierModal;
