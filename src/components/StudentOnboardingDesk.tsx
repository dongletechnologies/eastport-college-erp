/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International Training College - Existing Scholars Rapid Onboarding Hub
 * Dedicated Registrar Terminal for Rapid Consecutive Entry of Enrolled & Historical Scholars
 */

import React, { useState, useEffect } from "react";
import {
  Student,
  SchoolClass,
  ClassStream,
  Parent,
  StudentFeeBill,
  FeeReceipt,
  ExamMark,
  SchoolProfile,
  UserAccount,
  StudentStatus,
  Gender
} from "../types";
import {
  GraduationCap,
  UserCheck,
  UserPlus,
  Users,
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Shield,
  Lock as LockIcon,
  X,
  SlidersHorizontal,
  ArrowLeft,
  Check,
  Zap,
  BookOpen,
  User as UserIcon,
  Heart,
  ClipboardList,
  Award,
  RotateCcw
} from "lucide-react";
import { EASTPORT_COURSES_CATALOG, EASTPORT_SCHOOLS_DEPARTMENTS, EastportCollegeDatabase } from "../db";
import { isTopSystemAdmin } from "../lib/accessControl";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";
import { getNextAdmissionNumber } from "../utils/idFormatter";
import { formatDate } from "../lib/dateUtils";
import { DataPoolingService } from "../services/dataPoolingService";
import ParentSearchPicker from "./ParentSearchPicker";
import LectureVenueCohortPicker from "./LectureVenueCohortPicker";

export interface SessionOnboardedRecord {
  id: string;
  admissionNo: string;
  fullName: string;
  className: string;
  classId: string;
  intakeYear: string;
  status: StudentStatus;
  billsCount: number;
  totalBilled: number;
  totalPaid: number;
  balance: number;
  receiptCount: number;
  receiptSummaries: string[];
  timestamp: string;
}

export interface StudentOnboardingDeskProps {
  students: Student[];
  classes: SchoolClass[];
  streams: ClassStream[];
  parents: Parent[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  examMarks?: ExamMark[];
  profile?: SchoolProfile;
  role: string;
  currentUser?: UserAccount;
  onUpdateStudents: (v: Student[]) => void;
  onUpdateParents: (v: Parent[]) => void;
  onUpdateFeeBills: (v: StudentFeeBill[]) => void;
  onUpdateExamMarks?: (v: ExamMark[]) => void;
  onUpdateFeeReceipts?: (v: FeeReceipt[]) => void;
  logAction: (action: string, details: string) => void;
  onSwitchTab?: (tab: string) => void;
  isAdminUser?: boolean;
  isStandalone?: boolean;
  onClose?: () => void;
  previousTab?: string;
}

const getNextSequentialReceiptNumber = (recNo?: string): string => {
  if (!recNo) return "";
  const trimmed = recNo.trim();
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (match) {
    const prefix = match[1];
    const numStr = match[2];
    const nextNum = (parseInt(numStr, 10) + 1).toString();
    const padded = nextNum.padStart(numStr.length, "0");
    return `${prefix}${padded}`;
  }
  return "";
};

export default function StudentOnboardingDesk({
  students,
  classes,
  streams,
  parents,
  feeBills,
  feeReceipts,
  examMarks,
  profile,
  role,
  currentUser,
  onUpdateStudents,
  onUpdateParents,
  onUpdateFeeBills,
  onUpdateExamMarks,
  onUpdateFeeReceipts,
  logAction,
  onSwitchTab,
  isAdminUser = true,
  isStandalone = false,
  onClose,
  previousTab
}: StudentOnboardingDeskProps) {
  const resolvedBackTab = previousTab || "students";
  const resolvedBackLabel =
    resolvedBackTab === "admissions"
      ? "Admissions Desk"
      : resolvedBackTab === "alumni"
      ? "Alumni Hub"
      : resolvedBackTab === "dashboard"
      ? "Dashboard"
      : "Students Directory";

  // Resolve current active user to evaluate Top 3 Admin clearance
  const resolvedCurrentUser = currentUser || (() => {
    try {
      const raw = localStorage.getItem("eastport_college_current_user");
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  })();
  const isTopAdmin = isTopSystemAdmin(resolvedCurrentUser);

  // Sticky Presets Setting (stored in localStorage for persistent registrar speed)
  const [stickyPresets, setStickyPresets] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("eastport_onboard_sticky_presets");
      if (saved !== null) return JSON.parse(saved);
    } catch (e) {}
    return true;
  });

  useEffect(() => {
    try {
      localStorage.setItem("eastport_onboard_sticky_presets", JSON.stringify(stickyPresets));
    } catch (e) {}
  }, [stickyPresets]);

  // Session Onboarded Scholars Register (persists in sessionStorage across tab switching)
  const [sessionOnboardedList, setSessionOnboardedList] = useState<SessionOnboardedRecord[]>(() => {
    try {
      const saved = sessionStorage.getItem("eastport_session_onboarded_v1");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    try {
      sessionStorage.setItem("eastport_session_onboarded_v1", JSON.stringify(sessionOnboardedList));
    } catch (e) {}
  }, [sessionOnboardedList]);

  // Form State
  const [newstName, setNewstName] = useState("");
  const [newstPhone, setNewstPhone] = useState("");
  const [newstEmail, setNewstEmail] = useState("");
  const [newstGender, setNewstGender] = useState("Male");
  const [newstDob, setNewstDob] = useState("2005-01-01");
  const [newstClassId, setNewstClassId] = useState("");
  const [newstStreamId, setNewstStreamId] = useState("");
  const [newstGuardianId, setNewstGuardianId] = useState("");
  const [newstIsSelfSponsored, setNewstIsSelfSponsored] = useState(false);
  const [newstAllergies, setNewstAllergies] = useState("");
  const [newstEmergencyContactName, setNewstEmergencyContactName] = useState("");
  const [newstEmergencyContactPhone, setNewstEmergencyContactPhone] = useState("");
  const [newstPrevSchool, setNewstPrevSchool] = useState("");

  const [newstAdmissionYear, setNewstAdmissionYear] = useState<string>("2026");
  const [newstAdmissionDate, setNewstAdmissionDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [newstStatus, setNewstStatus] = useState<StudentStatus>(StudentStatus.ACTIVE);
  const [newstGraduationYear, setNewstGraduationYear] = useState<string>("2025");
  const [newstNationalId, setNewstNationalId] = useState("");
  const [newstKcseIndex, setNewstKcseIndex] = useState("");
  const [newstKcseGrade, setNewstKcseGrade] = useState("C");
  const [newstUseCustomAdmNo, setNewstUseCustomAdmNo] = useState<boolean>(false);
  const [newstCustomAdmNo, setNewstCustomAdmNo] = useState<string>("");
  const [newstTuitionFeeOverride, setNewstTuitionFeeOverride] = useState<number | "">("");
  const [newstBillingScope, setNewstBillingScope] = useState<"FULL_COHORT" | "ANNUAL" | "SINGLE_TERM">("FULL_COHORT");
  // Interactive custom fee adjustments per term
  const [termFeeOverrides, setTermFeeOverrides] = useState<Record<string, { tuition?: number; levies?: number }>>({});
  const [isAdjustingCohortTerms, setIsAdjustingCohortTerms] = useState(false);

  const handleUpdateTermFee = (termId: string, field: "tuition" | "levies", value: number | string) => {
    const num = value === "" ? undefined : Math.max(0, Number(value));
    setTermFeeOverrides((prev) => ({
      ...prev,
      [termId]: {
        ...prev[termId],
        [field]: num
      }
    }));
  };

  const handleResetTermFee = (termId: string) => {
    setTermFeeOverrides((prev) => {
      const next = { ...prev };
      delete next[termId];
      return next;
    });
  };

  const handleResetAllTermFees = () => {
    setTermFeeOverrides({});
  };

  const [newstOnboardSuccessMsg, setNewstOnboardSuccessMsg] = useState<string>("");
  // Auto SMS dispatch on onboarding - OFF by default, switchable strictly by Top 3 Admins
  const [newstSendInstantSms, setNewstSendInstantSms] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("eastport_onboard_instant_sms");
      if (saved !== null) return JSON.parse(saved);
      const dbSaved = EastportCollegeDatabase.get<boolean>("auto_sms_onboard_dispatch");
      if (typeof dbSaved === "boolean") return dbSaved;
    } catch (e) {}
    return false; // OFF by default
  });

  const handleToggleInstantSms = () => {
    if (!isTopAdmin) {
      alert("Access Restricted: Only System Top 3 Administrators (Kevin Nyabuto, Kevin Obiye, Purity Wanjiru) have permission to enable or disable automated SMS dispatch.");
      return;
    }
    const nextVal = !newstSendInstantSms;
    setNewstSendInstantSms(nextVal);
    try {
      localStorage.setItem("eastport_onboard_instant_sms", JSON.stringify(nextVal));
      EastportCollegeDatabase.save("auto_sms_onboard_dispatch", nextVal);
      logAction(
        "Auto SMS Dispatch Toggled",
        `Automated SMS credentials dispatch on student onboarding set to: ${nextVal ? "ENABLED (ON)" : "DISABLED (OFF)"} by ${resolvedCurrentUser?.fullName || "Top Admin"}`
      );
    } catch {}
  };

  // Multi-Receipt Entries with Offline Receipt Numbers
  const [newstReceipts, setNewstReceipts] = useState<Array<{
    id: string;
    manualReceiptNumber?: string;
    amount: number | "";
    method: string;
    reference: string;
    date: string;
    paymentReason?: string;
    allocatedTermId?: string;
  }>>([
    {
      id: "rec-init-1",
      manualReceiptNumber: "",
      amount: "",
      method: "Bank Deposit / Slip",
      reference: "",
      date: new Date().toISOString().split("T")[0],
      paymentReason: "Tuition & Cohort Levies",
      allocatedTermId: ""
    }
  ]);

  const handleAddReceiptRow = () => {
    setNewstReceipts((prev) => {
      const lastRec = prev[prev.length - 1];
      const suggestedRecNo = lastRec?.manualReceiptNumber ? getNextSequentialReceiptNumber(lastRec.manualReceiptNumber) : "";
      return [
        ...prev,
        {
          id: `rec-${Date.now()}-${prev.length + 1}`,
          manualReceiptNumber: suggestedRecNo,
          amount: "",
          method: lastRec?.method || "Bank Deposit / Slip",
          reference: "",
          date: lastRec?.date || newstAdmissionDate || new Date().toISOString().split("T")[0],
          paymentReason: "Tuition & Cohort Levies",
          allocatedTermId: ""
        }
      ];
    });
  };

  const handleUpdateReceiptRow = (id: string, field: string, value: any) => {
    setNewstReceipts((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleRemoveReceiptRow = (id: string) => {
    if (newstReceipts.length <= 1) {
      setNewstReceipts([
        {
          id: `rec-${Date.now()}`,
          manualReceiptNumber: "",
          amount: "",
          method: "Bank Deposit / Slip",
          reference: "",
          date: newstAdmissionDate || new Date().toISOString().split("T")[0],
          paymentReason: "Tuition & Cohort Levies",
          allocatedTermId: ""
        }
      ]);
      return;
    }
    setNewstReceipts((prev) => prev.filter((r) => r.id !== id));
  };

  // Calculations for preview & allocation
  const calculatedAdmNo = newstUseCustomAdmNo && newstCustomAdmNo.trim()
    ? newstCustomAdmNo.trim().toUpperCase()
    : getNextAdmissionNumber(students, newstClassId || "CBM", newstAdmissionYear);

  const selectedCourse = EASTPORT_COURSES_CATALOG.find((c) => c.id === newstClassId);
  const defaultTuition = selectedCourse ? selectedCourse.tuitionFee : 24000;
  const effectiveTuition = typeof newstTuitionFeeOverride === "number" && newstTuitionFeeOverride >= 0
    ? newstTuitionFeeOverride
    : defaultTuition;
  const mandatoryLevies = 6000;

  const intakeYearNum = parseInt(newstAdmissionYear || "2026", 10) || 2026;
  const isGraduated = newstStatus === StudentStatus.GRADUATED;
  const completionYearNum = isGraduated && newstGraduationYear
    ? parseInt(newstGraduationYear, 10)
    : (intakeYearNum + (selectedCourse?.duration?.includes("1 Year") || selectedCourse?.duration?.includes("Artisan") || selectedCourse?.duration?.includes("Higher Diploma") ? 0 : 1));

  const termTuitionCalculated = Math.round(effectiveTuition / 3);

  interface PreviewTerm {
    termId: string;
    termName: string;
    year: number;
    termNum: number;
    tuition: number;
    levies: number;
    total: number;
    isCustomized: boolean;
  }
  const cohortTermsPreview: PreviewTerm[] = [];

  const resolveTermValues = (termId: string, defaultTuitionVal: number, defaultLeviesVal: number) => {
    const override = termFeeOverrides[termId];
    const tuition = typeof override?.tuition === "number" ? Math.max(0, override.tuition) : defaultTuitionVal;
    const levies = typeof override?.levies === "number" ? Math.max(0, override.levies) : defaultLeviesVal;
    const isCustomized = typeof override?.tuition === "number" || typeof override?.levies === "number";
    return { tuition, levies, total: tuition + levies, isCustomized };
  };

  if (newstBillingScope === "SINGLE_TERM") {
    const termId = `Y${intakeYearNum}-T1`;
    const resolved = resolveTermValues(termId, termTuitionCalculated, mandatoryLevies);
    cohortTermsPreview.push({
      termId,
      termName: `Term 1 ${intakeYearNum} (Intake Term)`,
      year: intakeYearNum,
      termNum: 1,
      ...resolved
    });
  } else if (newstBillingScope === "ANNUAL") {
    for (let t = 1; t <= 3; t++) {
      const termId = `Y${intakeYearNum}-T${t}`;
      const defaultLev = (t === 1) ? mandatoryLevies : 0;
      const resolved = resolveTermValues(termId, termTuitionCalculated, defaultLev);
      cohortTermsPreview.push({
        termId,
        termName: `Term ${t} ${intakeYearNum}${t === 1 ? ' (Intake)' : ''}`,
        year: intakeYearNum,
        termNum: t,
        ...resolved
      });
    }
  } else {
    // FULL_COHORT
    for (let yr = intakeYearNum; yr <= completionYearNum; yr++) {
      for (let t = 1; t <= 3; t++) {
        const termId = `Y${yr}-T${t}`;
        const defaultLev = (yr === intakeYearNum && t === 1) ? mandatoryLevies : 0;
        const resolved = resolveTermValues(termId, termTuitionCalculated, defaultLev);
        cohortTermsPreview.push({
          termId,
          termName: `Term ${t} ${yr}${yr === intakeYearNum && t === 1 ? ' (Intake)' : ''}`,
          year: yr,
          termNum: t,
          ...resolved
        });
      }
    }
  }

  const hasCustomTerms = cohortTermsPreview.some((ct) => ct.isCustomized);

  const totalBilledPreview = cohortTermsPreview.reduce((sum, ct) => sum + ct.total, 0);
  const sumReceipts = newstReceipts.reduce((sum, r) => sum + (typeof r.amount === "number" ? Math.max(0, r.amount) : 0), 0);
  const currentPaidPreview = sumReceipts;
  const balancePreview = Math.max(0, totalBilledPreview - currentPaidPreview);

  // Form Submission
  const handleSubmit = (e: React.FormEvent, andAddAnother = false) => {
    e.preventDefault();
    if (!isAdminUser) {
      alert("Access Denied: Only administrators can onboard new students.");
      return;
    }
    if (!newstName.trim() || !newstDob) {
      alert("Please enter Student Full Name and Date of Birth.");
      return;
    }

    const selectedGuardianObj = parents.find((p) => p.id === newstGuardianId);
    const resolvedGuardianName = selectedGuardianObj
      ? selectedGuardianObj.fullName
      : (newstEmergencyContactName || (newstIsSelfSponsored ? newstName : "Parent / Guardian"));
    const resolvedGuardianPhone = selectedGuardianObj
      ? selectedGuardianObj.phone
      : (newstEmergencyContactPhone || (newstIsSelfSponsored ? (newstPhone || "+254 700 000 000") : "+254 700 000 000"));

    const finalAdmNo = newstUseCustomAdmNo && newstCustomAdmNo.trim()
      ? newstCustomAdmNo.trim().toUpperCase()
      : getNextAdmissionNumber(students, newstClassId || "CBM", newstAdmissionYear);

    const validPayments = newstReceipts
      .filter((r) => typeof r.amount === "number" && r.amount > 0)
      .map((r, idx) => ({
        manualReceiptNumber: r.manualReceiptNumber?.trim() || undefined,
        amount: Number(r.amount),
        method: r.method || "Bank Deposit / Slip",
        reference: r.reference.trim() || (r.manualReceiptNumber ? `REC-${r.manualReceiptNumber.trim()}` : `INIT-${Date.now().toString().slice(-6)}-${idx + 1}`),
        date: r.date || newstAdmissionDate,
        description: r.paymentReason || "Fee payment recorded during student onboarding",
        paymentReason: r.paymentReason || "Tuition & Cohort Levies",
        allocatedTermId: r.allocatedTermId || undefined
      }));

    const totalPaidAcrossReceipts = validPayments.reduce((sum, p) => sum + p.amount, 0);
    const paidNum = totalPaidAcrossReceipts;
    const tuitionNum = typeof newstTuitionFeeOverride === "number" && newstTuitionFeeOverride > 0 ? newstTuitionFeeOverride : undefined;

    const poolingResult = DataPoolingService.poolNewStudentEnrollment({
      fullName: newstName.trim(),
      gender: newstGender as Gender,
      dateOfBirth: newstDob,
      classId: newstClassId || classes[0]?.id || "C8",
      streamId: newstStreamId || "Full-Time Regular (Day) - Main Campus",
      guardianId: newstIsSelfSponsored ? "SELF" : (newstGuardianId || undefined),
      guardianName: resolvedGuardianName,
      guardianPhone: resolvedGuardianPhone,
      isSelfSponsored: newstIsSelfSponsored,
      studentPhone: newstPhone.trim() || undefined,
      studentEmail: newstEmail.trim() || undefined,
      nationalIdNo: newstNationalId.trim() || undefined,
      kcseGrade: newstKcseGrade || undefined,
      kcseIndexNo: newstKcseIndex.trim() || undefined,
      previousSchool: newstPrevSchool || "Secondary School",
      allergies: newstAllergies ? newstAllergies.split(",").map((a) => a.trim()) : [],
      currentStudents: students,
      currentParents: parents,
      currentFeeBills: feeBills,
      currentExamMarks: examMarks || [],
      currentReceipts: feeReceipts,
      activeYearId: newstAdmissionYear || "2026",
      activeTermId: `Y${newstAdmissionYear || "2026"}-T1`,
      admissionNo: finalAdmNo,
      admissionDate: newstAdmissionDate,
      status: newstStatus,
      graduationYear: newstStatus === StudentStatus.GRADUATED ? newstGraduationYear : undefined,
      customTuitionFee: tuitionNum,
      initialPaymentAmount: paidNum,
      paymentsList: validPayments,
      billingScope: newstBillingScope,
      cohortFeeSchedule: cohortTermsPreview.map((ct) => ({
        termId: ct.termId,
        termName: ct.termName,
        academicYearId: String(ct.year),
        tuitionAmount: ct.tuition,
        leviesAmount: ct.levies,
        totalTermAmount: ct.total
      })),
      paymentMethod: validPayments[0]?.method || "Bank Deposit / Slip",
      paymentReference: validPayments[0]?.reference || undefined,
      paymentDate: validPayments[0]?.date || newstAdmissionDate
    });

    // Direct canonical database persistence guarantee
    try {
      EastportCollegeDatabase.save("students", poolingResult.updatedStudents);
      EastportCollegeDatabase.save("parents", poolingResult.updatedParents);
      EastportCollegeDatabase.save("fee_bills", poolingResult.updatedFeeBills);
      if (poolingResult.updatedReceipts) {
        EastportCollegeDatabase.save("fee_receipts", poolingResult.updatedReceipts);
      }
      if (poolingResult.updatedExamMarks) {
        EastportCollegeDatabase.save("exam_marks", poolingResult.updatedExamMarks);
      }
    } catch (saveErr) {
      console.warn("Direct storage persistence notice:", saveErr);
    }

    onUpdateStudents(poolingResult.updatedStudents);
    onUpdateParents(poolingResult.updatedParents);
    onUpdateFeeBills(poolingResult.updatedFeeBills);
    if (onUpdateExamMarks) {
      onUpdateExamMarks(poolingResult.updatedExamMarks);
    }
    if (onUpdateFeeReceipts && poolingResult.updatedReceipts) {
      onUpdateFeeReceipts(poolingResult.updatedReceipts);
    }

    logAction(
      "Student Onboarded & Fully Pooled",
      `Enrolled student: ${newstName} (${poolingResult.newStudent.admissionNo}). Status: ${newstStatus}. Intake: ${newstAdmissionYear}. Paid to date: KES ${paidNum.toLocaleString()} (Bal: KES ${poolingResult.newStudent.balance.toLocaleString()}). Portal user account provisioned with first-time login enforcement. Guardian: ${resolvedGuardianName} (${resolvedGuardianPhone}).`
    );

    let instantSmsNotice = "";
    if (newstSendInstantSms) {
      try {
        const smsRes = PaymentAndSmsService.dispatchStudentWelcomeCredentialsSms({
          fullName: poolingResult.newStudent.fullName,
          admissionNo: poolingResult.newStudent.admissionNo,
          phone: poolingResult.newStudent.phone || newstPhone.trim(),
          guardianPhone: resolvedGuardianPhone,
          courseName: classes.find((c) => c.id === poolingResult.newStudent.classId)?.name
        }, "1234");
        if (smsRes.success) {
          instantSmsNotice = " 📱 SMS Login Credentials Dispatched to Student.";
        }
      } catch (smsErr) {
        console.warn("[Onboarding Instant SMS Notice]:", smsErr);
      }
    }

    const savedSummary = `✓ Successfully enrolled ${newstName} (${poolingResult.newStudent.admissionNo}) — Status: ${newstStatus}. Portal Login ready.${instantSmsNotice}`;

    const enteredReceiptNumbers = validPayments
      .map((p) => (p.manualReceiptNumber ? `#${p.manualReceiptNumber}` : p.reference))
      .filter(Boolean);

    const sessionRecord: SessionOnboardedRecord = {
      id: poolingResult.newStudent.id,
      admissionNo: poolingResult.newStudent.admissionNo,
      fullName: poolingResult.newStudent.fullName,
      className: classes.find((c) => c.id === poolingResult.newStudent.classId)?.name || poolingResult.newStudent.classId,
      classId: poolingResult.newStudent.classId,
      intakeYear: newstAdmissionYear || "2026",
      status: poolingResult.newStudent.status,
      billsCount: poolingResult.generatedBills.length,
      totalBilled: poolingResult.generatedBills.reduce((acc, b) => acc + (b.totalAmount || (b as any).billedAmount || 0), 0),
      totalPaid: paidNum,
      balance: poolingResult.newStudent.balance,
      receiptCount: poolingResult.newReceipts.length,
      receiptSummaries: enteredReceiptNumbers,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    };
    setSessionOnboardedList((prev) => [sessionRecord, ...prev]);

    // Find last manual receipt number to propose auto-increment for next student
    const lastEnteredManualRec = [...validPayments].reverse().find((p) => p.manualReceiptNumber)?.manualReceiptNumber;
    const nextSuggestedReceiptNo = lastEnteredManualRec ? getNextSequentialReceiptNumber(lastEnteredManualRec) : "";

    if (andAddAnother || isStandalone) {
      setNewstName("");
      setNewstPhone("");
      setNewstEmail("");
      setNewstNationalId("");
      setNewstKcseIndex("");
      setNewstCustomAdmNo("");
      setNewstUseCustomAdmNo(false);
      setNewstAllergies("");
      setNewstEmergencyContactName("");
      setNewstEmergencyContactPhone("");
      setNewstPrevSchool("");

      if (!stickyPresets) {
        setNewstClassId("");
        setNewstStreamId("");
        setNewstAdmissionYear("2026");
        setNewstStatus(StudentStatus.ACTIVE);
        setNewstGraduationYear("2025");
        setNewstTuitionFeeOverride("");
      }

      setNewstReceipts([
        {
          id: `rec-${Date.now()}`,
          manualReceiptNumber: nextSuggestedReceiptNo,
          amount: "",
          method: validPayments[0]?.method || "Bank Deposit / Slip",
          reference: "",
          date: newstAdmissionDate || new Date().toISOString().split("T")[0],
          paymentReason: "Tuition & Cohort Levies",
          allocatedTermId: ""
        }
      ]);
      setNewstOnboardSuccessMsg(savedSummary);
      setTimeout(() => {
        const el = document.getElementById("st-onboard-name");
        if (el) el.focus();
      }, 100);
    } else {
      setNewstName("");
      setNewstPhone("");
      setNewstEmail("");
      setNewstGender("Male");
      setNewstDob("2005-01-01");
      setNewstClassId("");
      setNewstStreamId("");
      setNewstGuardianId("");
      setNewstIsSelfSponsored(false);
      setNewstAllergies("");
      setNewstEmergencyContactName("");
      setNewstEmergencyContactPhone("");
      setNewstPrevSchool("");
      setNewstNationalId("");
      setNewstKcseIndex("");
      setNewstCustomAdmNo("");
      setNewstUseCustomAdmNo(false);
      setNewstReceipts([
        {
          id: "rec-init-1",
          manualReceiptNumber: "",
          amount: "",
          method: "Bank Deposit / Slip",
          reference: "",
          date: new Date().toISOString().split("T")[0],
          paymentReason: "Tuition & Cohort Levies",
          allocatedTermId: ""
        }
      ]);
      setNewstOnboardSuccessMsg("");
      onClose?.();
      alert(savedSummary);
    }
  };

  if (!isAdminUser) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl mx-auto my-12 text-center shadow-xs font-sans animate-fadeIn">
        <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <LockIcon className="w-8 h-8 text-amber-800" />
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase font-sans">
          Access Restricted: Existing Scholars Onboarding Desk
        </h2>
        <p className="text-slate-600 text-xs font-medium mt-2 leading-relaxed">
          Manual student enrollment, TVETA admission number allocation, cohort billing configuration, and offline fee receipt entry are restricted to College Administrators, Directors, and the Bursar desk.
        </p>
        <div className="mt-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-950 font-semibold text-left flex items-start gap-2.5">
          <Shield className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>Your active role (&ldquo;{role}&rdquo;) does not hold registrar clearance to onboard students into the master database.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans animate-fadeIn">
      {/* Compact Top Control Bar with Guided Navigation */}
      {isStandalone && (
        <div className="bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Guided Back Button returning user to their source module */}
            <button
              type="button"
              onClick={() => onSwitchTab?.(resolvedBackTab)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold border border-slate-300 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-98"
              title={`Return to ${resolvedBackLabel}`}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-700" />
              <span>Back to {resolvedBackLabel}</span>
            </button>

            <span className="text-slate-300 font-mono hidden sm:inline">|</span>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-slate-900 text-sm tracking-tight">
                Existing Scholars Rapid Onboarding
              </span>
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                TVETA Standard
              </span>
              <span className="text-[11px] text-slate-500 font-medium hidden md:inline">
                • Press <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-mono border border-slate-200 font-bold text-slate-800">Ctrl + Enter</kbd> to save &amp; advance
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStickyPresets(!stickyPresets)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                stickyPresets
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
              title="Toggle sticky presets between consecutive entries"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
              <span>Presets: <strong>{stickyPresets ? "ON" : "OFF"}</strong></span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchTab?.("students")}
              className={`px-3 py-1.5 rounded-lg font-bold border text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                resolvedBackTab === "students"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
              title="Open Student Directory"
            >
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span>Directory</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchTab?.("admissions")}
              className={`px-3 py-1.5 rounded-lg font-bold border text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                resolvedBackTab === "admissions"
                  ? "bg-teal-50 text-teal-800 border-teal-300"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
              title="Open Admissions Desk"
            >
              <UserPlus className="w-3.5 h-3.5 text-slate-500" />
              <span>Admissions</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchTab?.("alumni")}
              className={`px-3 py-1.5 rounded-lg font-bold border text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                resolvedBackTab === "alumni"
                  ? "bg-amber-50 text-amber-800 border-amber-300"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
              title="Open Alumni Hub"
            >
              <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
              <span>Alumni</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Student Onboarding Form */}
      <form
        id="add-student-onboard-form"
        onSubmit={(e) => handleSubmit(e, false)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            handleSubmit(e, true);
          }
        }}
        className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-4 text-xs animate-fadeIn"
      >
        {/* Consecutive Entry Toast Notification */}
        {newstOnboardSuccessMsg && (
          <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-900 p-3 rounded-xl flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-xs">{newstOnboardSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setNewstOnboardSuccessMsg("")}
              className="text-emerald-700 hover:text-emerald-900 text-xs font-black p-1 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Compact Form Title Bar */}
        <div className="border-b border-slate-200/80 pb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-slate-900 text-xs tracking-tight uppercase truncate">
                {isStandalone ? "Scholar Intake & Ledger Master Entry" : "Onboard Learner Profile"}
              </h4>
              <span className="text-slate-500 text-[10.5px] truncate block">
                Biodata, TVETA admission number, cohort terms, offline receipt books &amp; portal login
              </span>
            </div>
          </div>
          {!isStandalone && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
              title="Close Form"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* SECTION 1: ENROLLMENT STATUS, INTAKE COHORT & ADMISSION NUMBER */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>1. Academic Enrollment Status, Intake Year &amp; System Admission Number</span>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
              TVETA Kenya Standard
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="st-onboard-status" className="block text-slate-700 font-bold mb-1">
                Enrollment Status *
              </label>
              <select
                id="st-onboard-status"
                value={newstStatus}
                onChange={(e) => setNewstStatus(e.target.value as StudentStatus)}
                className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 font-bold text-xs text-slate-900 shadow-2xs"
              >
                <option value={StudentStatus.ACTIVE}>Active (Currently in School)</option>
                <option value={StudentStatus.GRADUATED}>Graduated (Alumni Completed Studies)</option>
                <option value="Completed Coursework">Completed Coursework (Pending Clearance)</option>
                <option value="On Attachment">On Attachment / Internship</option>
                <option value={StudentStatus.SUSPENDED}>Suspended / Deferred</option>
                <option value={StudentStatus.INACTIVE}>Inactive</option>
              </select>
            </div>

            <div>
              <label htmlFor="st-onboard-year" className="block text-slate-700 font-bold mb-1">
                Intake / Enrollment Year *
              </label>
              <select
                id="st-onboard-year"
                value={newstAdmissionYear}
                onChange={(e) => {
                  const yr = e.target.value;
                  setNewstAdmissionYear(yr);
                  if (newstAdmissionDate.endsWith("-01-15") || !newstAdmissionDate) {
                    setNewstAdmissionDate(`${yr}-01-15`);
                  }
                }}
                className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 font-bold text-xs text-slate-900 font-mono shadow-2xs"
              >
                <option value="2026">2026 (Current Academic Year)</option>
                <option value="2025">2025 Intake Cohort</option>
                <option value="2024">2024 Intake Cohort</option>
                <option value="2023">2023 Intake Cohort</option>
                <option value="2022">2022 Intake Cohort</option>
                <option value="2021">2021 Intake Cohort</option>
                <option value="2020">2020 Intake Cohort</option>
                <option value="2019">2019 Intake Cohort</option>
                <option value="2018">2018 Intake Cohort</option>
              </select>
            </div>

            <div>
              <label htmlFor="st-onboard-admdate" className="block text-slate-700 font-bold mb-1">
                Date of Admission *
              </label>
              <input
                id="st-onboard-admdate"
                type="date"
                required
                value={newstAdmissionDate}
                onChange={(e) => setNewstAdmissionDate(e.target.value)}
                className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono text-xs font-semibold text-slate-900 shadow-2xs"
              />
            </div>

            {newstStatus === StudentStatus.GRADUATED ? (
              <div>
                <label htmlFor="st-onboard-graddate" className="block text-purple-900 font-bold mb-1">
                  Graduation Year *
                </label>
                <select
                  id="st-onboard-graddate"
                  value={newstGraduationYear}
                  onChange={(e) => setNewstGraduationYear(e.target.value)}
                  className="w-full bg-purple-50 border border-purple-300 p-2 rounded-lg focus:ring-1 focus:ring-purple-500 font-mono text-xs font-bold text-purple-950 shadow-2xs"
                >
                  <option value="2026">Class of 2026</option>
                  <option value="2025">Class of 2025</option>
                  <option value="2024">Class of 2024</option>
                  <option value="2023">Class of 2023</option>
                  <option value="2022">Class of 2022</option>
                  <option value="2021">Class of 2021</option>
                  <option value="2020">Class of 2020</option>
                  <option value="2019">Class of 2019</option>
                  <option value="2018">Class of 2018</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="st-onboard-natid" className="block text-slate-700 font-bold mb-1">
                  National ID / Birth Cert No.
                </label>
                <input
                  id="st-onboard-natid"
                  type="text"
                  placeholder="e.g. 38472910 or BC/2005/01"
                  value={newstNationalId}
                  onChange={(e) => setNewstNationalId(e.target.value)}
                  className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-mono font-semibold text-slate-900 shadow-2xs"
                />
              </div>
            )}
          </div>

          <div className="bg-sky-50 border border-sky-200 p-2.5 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-sky-700 shrink-0" />
              <span className="font-bold text-sky-950">
                Academic Cohort: <strong className="text-emerald-900">{intakeYearNum} Intake Cohort</strong>
                {isGraduated ? ` — Graduated Class of ${completionYearNum} (Alumni Directory Indexed)` : ` — Est. Completion: ${completionYearNum}`}
              </span>
            </div>
            <span className="bg-sky-200/80 text-sky-900 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
              {cohortTermsPreview.length} Cohort Terms Scheduled
            </span>
          </div>

          {newstStatus === StudentStatus.GRADUATED && (
            <div className="bg-purple-50 border border-purple-200 text-purple-950 p-3 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-700 shrink-0" />
                <div>
                  <span className="font-extrabold text-xs block text-purple-950">
                    Automatic Alumni Directory &amp; Clearance Hub Routing
                  </span>
                  <span className="text-[11px] text-purple-800">
                    Upon saving, this learner will automatically be routed into the official <strong>Alumni Directory (Class of {newstGraduationYear})</strong> with completion credentials, clearance ledger, and certificate tracking.
                  </span>
                </div>
              </div>
              <span className="bg-purple-200/80 text-purple-950 px-2 py-1 rounded-md text-[10px] font-bold font-mono shrink-0">
                Class of {newstGraduationYear}
              </span>
            </div>
          )}

          {/* System Generated Admission Number Box */}
          <div className="bg-emerald-50/80 border border-emerald-200 p-3.5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded">
                  System Allocated Admission Number
                </span>
                <span className="text-[10px] text-emerald-700 font-bold">Auto-Generated by System</span>
              </div>
              <div className="text-base sm:text-lg font-black font-mono text-emerald-950 mt-1">
                {calculatedAdmNo}
              </div>
              <div className="text-[10px] text-emerald-700">
                {newstUseCustomAdmNo 
                  ? "Custom legacy admission number active. System will bind this exact ID to user login & bills."
                  : `Automatically sequential for ${selectedCourse ? selectedCourse.name : "Selected Program"} (${newstAdmissionYear} Cohort). Guaranteed collision-free.`}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 shrink-0">
              <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-emerald-300 text-xs font-bold text-emerald-900 shadow-2xs">
                <input
                  type="checkbox"
                  checked={newstUseCustomAdmNo}
                  onChange={(e) => setNewstUseCustomAdmNo(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Enter Custom / Legacy Adm No</span>
              </label>
              {newstUseCustomAdmNo && (
                <input
                  type="text"
                  placeholder="e.g. EITC/HLTH/014/024"
                  value={newstCustomAdmNo}
                  onChange={(e) => setNewstCustomAdmNo(e.target.value)}
                  className="bg-white border-2 border-emerald-400 p-1.5 rounded-lg font-mono text-xs font-bold text-emerald-950 w-48 shadow-inner"
                />
              )}
            </div>
          </div>
        </div>

        {/* SECTION 2: SCHOLAR BIO & DEMOGRAPHICS */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100 text-slate-800 font-bold text-xs">
            <UserIcon className="w-4 h-4 text-emerald-600" />
            <span>2. Scholar Biodata &amp; Contact Demographics</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="st-onboard-name" className="block text-slate-700 font-bold mb-1">
                Full Student Name *
              </label>
              <input
                id="st-onboard-name"
                type="text"
                required
                placeholder="e.g. Cynthia Mwende"
                value={newstName}
                onChange={(e) => setNewstName(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-semibold text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-gender" className="block text-slate-700 font-bold mb-1">
                Gender *
              </label>
              <select
                id="st-onboard-gender"
                value={newstGender}
                onChange={(e) => setNewstGender(e.target.value)}
                className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-semibold text-slate-900 shadow-2xs"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label htmlFor="st-onboard-dob" className="block text-slate-700 font-bold mb-1">
                Date of Birth *
              </label>
              <input
                id="st-onboard-dob"
                type="date"
                required
                value={newstDob}
                onChange={(e) => setNewstDob(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-mono text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-phone" className="block text-slate-700 font-bold mb-1 flex items-center justify-between">
                <span>Student Mobile Phone</span>
                <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded font-bold uppercase">For SMS OTP</span>
              </label>
              <input
                id="st-onboard-phone"
                type="text"
                placeholder="e.g. 0712345678 or +254 712 345 678"
                value={newstPhone}
                onChange={(e) => setNewstPhone(e.target.value)}
                className="w-full bg-emerald-50/40 p-2 border border-emerald-300 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono text-xs font-bold text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-email" className="block text-slate-700 font-bold mb-1">
                Student Email
              </label>
              <input
                id="st-onboard-email"
                type="email"
                placeholder="e.g. student@gmail.com"
                value={newstEmail}
                onChange={(e) => setNewstEmail(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-prev" className="block text-slate-700 font-bold mb-1">
                Previous Institution / School
              </label>
              <input
                id="st-onboard-prev"
                type="text"
                placeholder="e.g. KMTC / Kabianga High School"
                value={newstPrevSchool}
                onChange={(e) => setNewstPrevSchool(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-kcse-idx" className="block text-slate-700 font-bold mb-1">
                KCSE Index Number
              </label>
              <input
                id="st-onboard-kcse-idx"
                type="text"
                placeholder="e.g. 12345678001/2023"
                value={newstKcseIndex}
                onChange={(e) => setNewstKcseIndex(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-mono text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-kcse-grade" className="block text-slate-700 font-bold mb-1">
                KCSE Mean Grade
              </label>
              <select
                id="st-onboard-kcse-grade"
                value={newstKcseGrade}
                onChange={(e) => setNewstKcseGrade(e.target.value)}
                className="w-full bg-slate-50/80 p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-bold text-slate-900 shadow-2xs"
              >
                <option value="">-- Select Grade (Optional) --</option>
                <option value="A">Grade A (Plain)</option>
                <option value="A-">Grade A- (Minus)</option>
                <option value="B+">Grade B+ (Plus)</option>
                <option value="B">Grade B (Plain)</option>
                <option value="B-">Grade B- (Minus)</option>
                <option value="C+">Grade C+ (Plus)</option>
                <option value="C">Grade C (Plain)</option>
                <option value="C-">Grade C- (Minus)</option>
                <option value="D+">Grade D+ (Plus)</option>
                <option value="D">Grade D (Plain)</option>
                <option value="D-">Grade D- (Minus)</option>
                <option value="E">Grade E</option>
                <option value="Other / Non-KCSE">Other / Non-KCSE / Mature Entry</option>
              </select>
            </div>

            {newstStatus === StudentStatus.GRADUATED && (
              <div>
                <label htmlFor="st-onboard-natid-grad" className="block text-slate-700 font-bold mb-1">
                  National ID / Birth Cert No.
                </label>
                <input
                  id="st-onboard-natid-grad"
                  type="text"
                  placeholder="e.g. 38472910"
                  value={newstNationalId}
                  onChange={(e) => setNewstNationalId(e.target.value)}
                  className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-mono font-semibold text-slate-900"
                />
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: ACADEMIC PROGRAM & STUDY DELIVERY */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100 text-slate-800 font-bold text-xs">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>3. Enrolled Academic Course &amp; Study Delivery Mode</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-onboard-class" className="block text-slate-700 font-bold mb-1">
                Academic Course / Program *
              </label>
              <select
                id="st-onboard-class"
                required
                value={newstClassId}
                onChange={(e) => {
                  const classVal = e.target.value;
                  setNewstClassId(classVal);
                  const matchingSt = streams.find((st) => st.classId === classVal);
                  if (matchingSt) setNewstStreamId(matchingSt.id);
                }}
                className="w-full bg-slate-50/80 p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:bg-white font-bold text-slate-900 text-xs shadow-2xs"
              >
                <option value="">-- Select Enrolled Course / Program --</option>
                {EASTPORT_SCHOOLS_DEPARTMENTS.map((sch) => {
                  const schoolCourses = EASTPORT_COURSES_CATALOG.filter((c) => c.school === sch);
                  if (schoolCourses.length === 0) return null;
                  return (
                    <optgroup key={sch} label={sch}>
                      {schoolCourses.map((crs) => (
                        <option key={crs.id} value={crs.id}>
                          {crs.name} ({crs.duration} — {crs.level})
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
                {(() => {
                  const catalogIds = new Set(EASTPORT_COURSES_CATALOG.map((c) => c.id));
                  const extraClasses = classes.filter((c) => !catalogIds.has(c.id));
                  if (extraClasses.length === 0) return null;
                  return (
                    <optgroup label="Additional Campus Programs">
                      {extraClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  );
                })()}
              </select>
              <span className="text-[10px] text-slate-500 block mt-1">
                Selecting a program automatically links syllabus modules, TVETA curriculum, and credit hours.
              </span>
            </div>

            <div>
              <LectureVenueCohortPicker
                streams={streams}
                classes={classes}
                selectedClassId={newstClassId}
                value={newstStreamId}
                onChange={(val) => setNewstStreamId(val)}
                label="Lecture Venue / Study Mode / Cohort"
                required={false}
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: HISTORICAL & INITIAL FEE PAYMENTS CAPTURE */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-100 gap-2">
            <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>
                4. Fee Invoicing, Cohort Terms Allocation &amp; Offline Payment Receipts ({newstReceipts.length} {newstReceipts.length === 1 ? "Receipt" : "Receipts"})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold uppercase">
                Instant Ledger Credit
              </span>
            </div>
          </div>

          {/* Cohort Terms Invoicing Scope Selector & Tuition Override */}
          <div className="bg-slate-50/90 p-3.5 rounded-xl border border-slate-200/90 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <span className="text-slate-800 font-black text-xs block">
                  Academic Cohort Billing Scope ({intakeYearNum} Intake — {selectedCourse ? selectedCourse.name : "Selected Course"})
                </span>
                <span className="text-[10px] text-slate-500">
                  Defines how terms are scheduled and billed across the student&apos;s lifecycle.
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200 self-start md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setNewstBillingScope("FULL_COHORT")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                    newstBillingScope === "FULL_COHORT"
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Full Cohort Lifecycle ({cohortTermsPreview.length} Terms)
                </button>
                <button
                  type="button"
                  onClick={() => setNewstBillingScope("ANNUAL")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                    newstBillingScope === "ANNUAL"
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  1st Year Only (3 Terms)
                </button>
                <button
                  type="button"
                  onClick={() => setNewstBillingScope("SINGLE_TERM")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                    newstBillingScope === "SINGLE_TERM"
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Single Term (1 Term)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
              <div>
                <label htmlFor="st-onboard-tuition" className="block text-slate-700 font-bold mb-0.5 text-xs">
                  Base Course Tuition Fee (KES per Year / Program)
                </label>
                <input
                  id="st-onboard-tuition"
                  type="number"
                  placeholder={`Default: KES ${defaultTuition.toLocaleString()}`}
                  value={newstTuitionFeeOverride}
                  onChange={(e) => setNewstTuitionFeeOverride(e.target.value ? Number(e.target.value) : "")}
                  className="w-full bg-white p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono text-xs font-semibold text-slate-900"
                />
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Term rate auto-calculates to KES {termTuitionCalculated.toLocaleString()} per term. One-time levies (+ KES 6,000) apply on Term 1.
                </span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase text-slate-700 tracking-wider">
                      Cohort Terms Fee Schedule Breakdown
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-mono font-bold">
                      {cohortTermsPreview.length} {cohortTermsPreview.length === 1 ? "Term" : "Terms"}
                    </span>
                    {hasCustomTerms && (
                      <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded font-bold">
                        Custom Adjusted
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {hasCustomTerms && (
                      <button
                        type="button"
                        onClick={handleResetAllTermFees}
                        className="text-[10px] text-rose-600 hover:text-rose-800 font-bold px-2 py-0.5 rounded hover:bg-rose-50 flex items-center gap-1 cursor-pointer transition-colors"
                        title="Revert all terms back to standard course defaults"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Defaults</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsAdjustingCohortTerms(!isAdjustingCohortTerms)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                        isAdjustingCohortTerms
                          ? "bg-emerald-700 text-white border-emerald-800 shadow-2xs"
                          : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>{isAdjustingCohortTerms ? "Close Term Adjuster" : "Adjust Terms Fee Breakdown"}</span>
                    </button>
                  </div>
                </div>

                {/* Collapsed Pill Overview */}
                {!isAdjustingCohortTerms ? (
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
                    {cohortTermsPreview.map((ct) => (
                      <span
                        key={ct.termId}
                        className={`border px-2 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1.5 transition-all ${
                          ct.isCustomized
                            ? "bg-amber-50/80 border-amber-300 text-amber-950 font-bold"
                            : "bg-slate-50 border-slate-200 text-slate-800"
                        }`}
                        title={`${ct.termName}: Tuition KES ${ct.tuition.toLocaleString()}${ct.levies > 0 ? ` + Levies KES ${ct.levies.toLocaleString()}` : ''}${ct.isCustomized ? ' (Adjusted)' : ''}`}
                      >
                        <span className="font-semibold text-slate-600">{ct.termName}:</span>
                        <strong className="text-emerald-900">KES {ct.total.toLocaleString()}</strong>
                        {ct.isCustomized && (
                          <span className="text-[8px] bg-amber-200 text-amber-900 px-1 py-0.2 rounded font-black uppercase">
                            Adjusted
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  /* Expanded Interactive Term Adjuster Grid */
                  <div className="pt-2 border-t border-slate-200/80 space-y-2">
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Adjust term tuition and mandatory levies per term for this scholar or cohort. Fee bills and ledger billing will reflect these customized targets.
                    </p>
                    <div className="overflow-x-auto max-h-64 border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border-b border-slate-200 sticky top-0 z-10">
                          <tr>
                            <th className="py-2 px-2.5">Cohort Term</th>
                            <th className="py-2 px-2">Academic Year</th>
                            <th className="py-2 px-2">Tuition Fee (KES)</th>
                            <th className="py-2 px-2">Levies (KES)</th>
                            <th className="py-2 px-2.5 text-right">Term Target (KES)</th>
                            <th className="py-2 px-2 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white font-mono">
                          {cohortTermsPreview.map((ct) => (
                            <tr key={ct.termId} className={ct.isCustomized ? "bg-amber-50/40" : "hover:bg-slate-50/60"}>
                              <td className="py-2 px-2.5 font-bold text-slate-900 font-sans text-xs">
                                {ct.termName}
                                {ct.isCustomized && (
                                  <span className="ml-1.5 text-[8px] bg-amber-100 text-amber-900 px-1 py-0.2 rounded font-bold font-mono">
                                    MODIFIED
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 text-slate-600 text-[11px] font-sans">
                                {ct.year} (Term {ct.termNum})
                              </td>
                              <td className="py-1 px-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="500"
                                  value={ct.tuition}
                                  onChange={(e) => handleUpdateTermFee(ct.termId, "tuition", e.target.value)}
                                  className="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-bold text-slate-900 focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-1 px-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="500"
                                  value={ct.levies}
                                  onChange={(e) => handleUpdateTermFee(ct.termId, "levies", e.target.value)}
                                  className="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-bold text-slate-900 focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2 px-2.5 text-right font-black text-emerald-900 text-xs">
                                KES {ct.total.toLocaleString()}
                              </td>
                              <td className="py-2 px-2 text-center">
                                {ct.isCustomized ? (
                                  <button
                                    type="button"
                                    onClick={() => handleResetTermFee(ct.termId)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                    title="Revert this term to course default"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-400 font-sans italic">Default</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-xs">
                          <tr>
                            <td colSpan={4} className="py-2 px-2.5 text-slate-700 font-sans">
                              Total Projected Cohort Invoicing ({cohortTermsPreview.length} Terms):
                            </td>
                            <td className="py-2 px-2.5 text-right font-black text-emerald-950 font-mono text-sm">
                              KES {totalBilledPreview.toLocaleString()}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => setIsAdjustingCohortTerms(false)}
                                className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[10px] font-sans font-bold cursor-pointer"
                              >
                                Done
                              </button>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Receipt Repeater List with Offline Physical Receipt No */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Offline Physical Receipt Entries
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
                  Receipt Book Serials &amp; Term Credit
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Enter physical paper receipt numbers (e.g. 608, 619, REC-0412) or leave blank for system numbering
              </span>
            </div>

            {newstReceipts.map((rec, rIdx) => (
              <div
                key={rec.id}
                className="bg-slate-50/60 p-3.5 rounded-xl border border-slate-200 space-y-2.5 relative group hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="bg-emerald-700 text-white font-mono font-bold text-[10px] px-2 py-0.5 rounded-md">
                      Receipt #{rIdx + 1}
                    </span>
                    {rec.manualReceiptNumber && (
                      <span className="bg-amber-100 text-amber-900 border border-amber-300 font-mono font-bold text-[10px] px-2 py-0.5 rounded-md">
                        Offline Book Serial: #{rec.manualReceiptNumber}
                      </span>
                    )}
                    {typeof rec.amount === "number" && rec.amount > 0 && (
                      <span className="font-mono font-black text-emerald-800 text-xs">
                        KES {rec.amount.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveReceiptRow(rec.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                    title={newstReceipts.length > 1 ? "Remove this receipt" : "Clear receipt fields"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5">
                  <div>
                    <label className="block text-slate-800 font-bold mb-1 text-[11px]">
                      Offline Receipt No.
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 608 or REC-0412"
                      value={rec.manualReceiptNumber || ""}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "manualReceiptNumber", e.target.value)}
                      className="w-full bg-white border border-slate-300 p-2 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono text-xs font-bold text-slate-900 shadow-2xs"
                      title="Physical paper receipt book number"
                    />
                    <span className="text-[9px] text-slate-400 block mt-0.5">Auto-generates if empty</span>
                  </div>

                  <div>
                    <label className="block text-emerald-950 font-bold mb-1 text-[11px]">
                      Amount Paid (KES) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 15000"
                      value={rec.amount}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "amount", e.target.value ? Number(e.target.value) : "")}
                      className="w-full bg-white border border-emerald-400 p-2 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono text-xs font-black text-emerald-950 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      Payment Method *
                    </label>
                    <select
                      value={rec.method}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "method", e.target.value)}
                      className="w-full bg-white p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-semibold text-slate-900 shadow-2xs"
                    >
                      <option value="Bank Deposit / Slip">Bank Deposit / Slip</option>
                      <option value="M-Pesa">M-Pesa Paybill / STK</option>
                      <option value="Cash">Cash at Bursar Office</option>
                      <option value="CDF / County Bursary">CDF / County Bursary</option>
                      <option value="HELB / HEF">HELB / Higher Education Fund</option>
                      <option value="Direct Bank Transfer">Direct Bank Transfer</option>
                      <option value="Cheque">Cheque Deposit</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      Slip / Reference No. *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. KCB-DEP-4991, QK89..."
                      value={rec.reference}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "reference", e.target.value)}
                      className="w-full bg-white p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-mono font-semibold text-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      Payment Date *
                    </label>
                    <input
                      type="date"
                      value={rec.date}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "date", e.target.value)}
                      className="w-full bg-white p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-mono font-semibold text-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      Allocated Cohort Term
                    </label>
                    <select
                      value={rec.allocatedTermId || ""}
                      onChange={(e) => handleUpdateReceiptRow(rec.id, "allocatedTermId", e.target.value)}
                      className="w-full bg-white p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 text-xs font-semibold text-slate-900 shadow-2xs"
                    >
                      <option value="">Auto-Waterfall (Oldest Unpaid Term)</option>
                      {cohortTermsPreview.map((ct) => (
                        <option key={ct.termId} value={ct.termId}>
                          {ct.termName} (KES {ct.total.toLocaleString()})
                        </option>
                      ))}
                      <option value="LEVIES">Registration Levies (KES 6,000)</option>
                      <option value="GENERAL">General Cohort Credit</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleAddReceiptRow}
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-700" />
              <span>Add Another Offline Fee Receipt (Bank Slip, M-Pesa, Cash, or Bursary)</span>
            </button>
          </div>

          {/* Live Financial Ledger Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Total Invoiced</span>
                <span className="font-mono font-extrabold text-slate-800 text-sm">
                  KES {totalBilledPreview.toLocaleString()}
                </span>
              </div>
              <span className="text-slate-300 font-mono text-base">-</span>
              <div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-emerald-700 block uppercase font-bold">Total Paid</span>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1 rounded font-mono font-bold">
                    {newstReceipts.filter((r) => typeof r.amount === "number" && r.amount > 0).length} receipts
                  </span>
                </div>
                <span className="font-mono font-extrabold text-emerald-800 text-sm">
                  KES {currentPaidPreview.toLocaleString()}
                </span>
              </div>
              <span className="text-slate-300 font-mono text-base">=</span>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Remaining Balance</span>
                <span className={`font-mono font-black text-sm ${balancePreview <= 0 ? "text-emerald-700" : "text-amber-800"}`}>
                  KES {balancePreview.toLocaleString()}
                </span>
              </div>
            </div>

            {balancePreview <= 0 && currentPaidPreview > 0 && (
              <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black uppercase flex items-center gap-1 border border-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Cleared / Fully Paid</span>
              </span>
            )}
          </div>
        </div>

        {/* SECTION 5: RELATIONAL PARENT / GUARDIAN ACCOUNT */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100 text-slate-800 font-bold text-xs">
            <Heart className="w-4 h-4 text-rose-500" />
            <span>5. Relational Parent / Guardian Account &amp; Emergency Contacts</span>
          </div>

          <div>
            <ParentSearchPicker
              parents={parents}
              selectedParentId={newstGuardianId}
              onSelectParent={(parent) => {
                if (parent) {
                  setNewstGuardianId(parent.id);
                  setNewstEmergencyContactName(parent.fullName);
                  setNewstEmergencyContactPhone(parent.phone);
                } else {
                  setNewstGuardianId("");
                }
              }}
              onParentCreated={(newP) => {
                onUpdateParents([newP, ...parents]);
                setNewstGuardianId(newP.id);
                setNewstEmergencyContactName(newP.fullName);
                setNewstEmergencyContactPhone(newP.phone);
              }}
              allowSelfSponsored={true}
              isSelfSponsored={newstIsSelfSponsored}
              onToggleSelfSponsored={(val) => {
                setNewstIsSelfSponsored(val);
                if (val) {
                  setNewstGuardianId("");
                  setNewstEmergencyContactName(newstName || "Self");
                  setNewstEmergencyContactPhone(newstPhone || "+254 700 000 000");
                }
              }}
              studentNameContext={newstName || "New Scholar"}
              label="Link Registered Parent / Guardian Account"
              required={!newstIsSelfSponsored}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1 border-t border-slate-100">
            <div>
              <label htmlFor="st-onboard-emname" className="block text-slate-700 font-bold mb-1">
                Emergency Contact Name
              </label>
              <input
                id="st-onboard-emname"
                type="text"
                placeholder="e.g. Jane Kimani (Next of Kin)"
                value={newstEmergencyContactName}
                onChange={(e) => setNewstEmergencyContactName(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-emphone" className="block text-slate-700 font-bold mb-1">
                Emergency Contact Phone
              </label>
              <input
                id="st-onboard-emphone"
                type="text"
                placeholder="e.g. +254 711 000 111"
                value={newstEmergencyContactPhone}
                onChange={(e) => setNewstEmergencyContactPhone(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-mono text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="st-onboard-allergies" className="block text-slate-700 font-bold mb-1">
                Allergies (comma-separated list)
              </label>
              <input
                id="st-onboard-allergies"
                type="text"
                placeholder="e.g. Penicillin, Dust"
                value={newstAllergies}
                onChange={(e) => setNewstAllergies(e.target.value)}
                className="w-full bg-slate-50/60 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* SECTION 6: AUTOMATIC PORTAL LOGIN CREDENTIALS CALLOUT */}
        <div className="bg-sky-50/80 border border-sky-200 p-4 rounded-xl flex items-start gap-3">
          <div className="p-2 bg-sky-100 text-sky-800 rounded-lg shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-sky-700" />
          </div>
          <div className="space-y-1">
            <h5 className="font-extrabold text-sky-950 text-xs flex items-center gap-2">
              <span>Automatic Portal Login Credentials &amp; First-Time Login Enforced</span>
              <span className="bg-sky-200/80 text-sky-900 px-2 py-0.5 rounded text-[10px] font-mono">
                Security Policy
              </span>
            </h5>
            <p className="text-[11px] text-sky-800 leading-relaxed">
              Upon saving, an active student account will automatically be provisioned in the user directory with:
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1 text-sky-900">
              <div>
                <span className="text-[10px] text-sky-600 font-sans block font-bold uppercase">Username / ID</span>
                <strong className="text-sky-950">{calculatedAdmNo}</strong>
              </div>
              <div>
                <span className="text-[10px] text-sky-600 font-sans block font-bold uppercase">Default PIN</span>
                <strong className="text-sky-950">1234</strong>
              </div>
              <div>
                <span className="text-[10px] text-sky-600 font-sans block font-bold uppercase">First-Time Login</span>
                <strong className="text-emerald-800">ENFORCED (Mandatory PIN change &amp; phone link)</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          {isStandalone ? (
            <button
              type="button"
              onClick={() => onSwitchTab?.(resolvedBackTab)}
              className="px-4 py-2 rounded-xl bg-slate-200/90 hover:bg-slate-300 font-extrabold text-slate-800 transition-colors cursor-pointer text-xs w-full sm:w-auto flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-700" />
              <span>Back to {resolvedBackLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300 font-bold text-slate-700 transition-colors cursor-pointer text-xs w-full sm:w-auto"
            >
              Cancel Onboard
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleToggleInstantSms}
              disabled={!isTopAdmin}
              className={`px-3 py-2 rounded-xl border text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                !isTopAdmin
                  ? "opacity-60 bg-slate-100 text-slate-500 border-slate-300 cursor-not-allowed"
                  : newstSendInstantSms
                  ? "bg-indigo-50 text-indigo-900 border-indigo-300 hover:bg-indigo-100 cursor-pointer"
                  : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200 cursor-pointer"
              }`}
              title={
                isTopAdmin
                  ? "Toggle automated welcome SMS credentials dispatch on scholar enrollment"
                  : "Restricted: Only System Top 3 Administrators (Kevin Nyabuto, Kevin Obiye, Purity Wanjiru) can switch Auto SMS ON/OFF"
              }
            >
              {!isTopAdmin ? (
                <LockIcon className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Zap className={`w-3.5 h-3.5 ${newstSendInstantSms ? "text-indigo-600" : "text-slate-400"}`} />
              )}
              <span>Instant SMS PIN: {newstSendInstantSms ? "ON" : "OFF"}</span>
              {!isTopAdmin && (
                <span className="text-[9px] bg-slate-200 text-slate-600 px-1 py-0.2 rounded font-normal">Top 3 Admins</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setStickyPresets(!stickyPresets)}
              className={`px-3 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                stickyPresets
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                  : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200"
              }`}
              title="Keep Course, Intake Year, Campus, and Tuition sticky between entries"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Presets: {stickyPresets ? "Sticky ON" : "Reset OFF"}</span>
            </button>

            <button
              type="button"
              onClick={(e) => handleSubmit(e, true)}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-bold border border-emerald-300 transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-98"
              title="Saves student, prints credentials, and keeps course/cohort ready for the next entry"
            >
              <Plus className="w-4 h-4 text-emerald-700" />
              <span>Save &amp; Add Next Scholar</span>
              <kbd className="hidden md:inline-block ml-1 px-1.5 py-0.2 bg-emerald-200/80 rounded text-[9px] font-mono font-bold text-emerald-900 border border-emerald-300">
                Ctrl+Enter
              </kbd>
            </button>

            <button
              type="submit"
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold shadow-sm hover:shadow transition-all cursor-pointer text-xs flex items-center justify-center gap-2 active:scale-98"
            >
              <UserPlus className="w-4 h-4" />
              <span>Confirm &amp; Complete</span>
            </button>
          </div>
        </div>
      </form>

      {/* Live Session Batch Register Table */}
      {(isStandalone || sessionOnboardedList.length > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs font-sans mt-5">
          <div className="p-4 bg-gradient-to-r from-slate-900 to-[#1b2a6b] text-white flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <span>Active Session Batch Register</span>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                    {sessionOnboardedList.length} {sessionOnboardedList.length === 1 ? "Scholar" : "Scholars"} Recorded
                  </span>
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Real-time audit register of students onboarded during this active browser data entry session
                </p>
              </div>
            </div>

            {sessionOnboardedList.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                  <span className="text-[9.5px] text-slate-300 block uppercase font-mono">Total Invoiced</span>
                  <strong className="text-emerald-300 font-mono text-[11px]">
                    KES {sessionOnboardedList.reduce((s, r) => s + r.totalBilled, 0).toLocaleString()}
                  </strong>
                </div>
                <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                  <span className="text-[9.5px] text-slate-300 block uppercase font-mono">Receipts Paid</span>
                  <strong className="text-teal-300 font-mono text-[11px]">
                    KES {sessionOnboardedList.reduce((s, r) => s + r.totalPaid, 0).toLocaleString()}
                  </strong>
                </div>
                <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                  <span className="text-[9.5px] text-slate-300 block uppercase font-mono">Net Outstanding</span>
                  <strong className="text-amber-300 font-mono text-[11px]">
                    KES {sessionOnboardedList.reduce((s, r) => s + r.balance, 0).toLocaleString()}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {sessionOnboardedList.length === 0 ? (
            <div className="p-8 text-center bg-slate-50/50">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <UserCheck className="w-6 h-6" />
              </div>
              <h5 className="font-bold text-slate-700 text-xs">No Scholars Recorded in Current Session Yet</h5>
              <p className="text-slate-400 text-[11px] mt-1 max-w-md mx-auto">
                Fill the form above and click &quot;Save &amp; Add Next Scholar&quot; (or press Ctrl + Enter). As you enter each student, their TVETA admission number, fee allocations, and offline receipt records will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[9.5px] tracking-wider">
                    <th className="py-2.5 px-3 pl-4">#</th>
                    <th className="py-2.5 px-3">Admission No</th>
                    <th className="py-2.5 px-3">Scholar Name</th>
                    <th className="py-2.5 px-3">Program &amp; Faculty</th>
                    <th className="py-2.5 px-3">Intake &amp; Status</th>
                    <th className="py-2.5 px-3">Offline Receipts</th>
                    <th className="py-2.5 px-3">Invoiced / Paid</th>
                    <th className="py-2.5 px-3">Net Balance</th>
                    <th className="py-2.5 px-3">Logged At</th>
                    <th className="py-2.5 px-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessionOnboardedList.map((rec, idx) => (
                    <tr key={rec.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 pl-4 font-mono font-bold text-slate-400">
                        {sessionOnboardedList.length - idx}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-700 whitespace-nowrap">
                        {rec.admissionNo}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {rec.fullName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[180px] truncate" title={rec.className}>
                        {rec.className}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                          rec.status === StudentStatus.GRADUATED
                            ? "bg-purple-100 text-purple-800 border border-purple-200"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}>
                          {rec.intakeYear} • {rec.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">
                        {rec.receiptSummaries.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {rec.receiptSummaries.map((rStr, rIdx) => (
                              <span key={rIdx} className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                                {rStr}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">No receipts logged</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px]">
                        <span className="text-slate-500">KES {rec.totalBilled.toLocaleString()}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <strong className="text-emerald-700">KES {rec.totalPaid.toLocaleString()}</strong>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap font-mono font-bold text-[11px]">
                        {rec.balance === 0 ? (
                          <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px]">
                            ✓ Paid (0)
                          </span>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10px]">
                            KES {rec.balance.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[10px] whitespace-nowrap">
                        {formatDate(rec.timestamp)}
                      </td>
                      <td className="py-2.5 px-3 pr-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSwitchTab?.("students")}
                          className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 font-bold px-2 py-1 rounded transition-colors text-[10px] cursor-pointer"
                          title="Locate student in directory"
                        >
                          View in Directory →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
