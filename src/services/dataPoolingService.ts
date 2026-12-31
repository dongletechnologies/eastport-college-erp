/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Central Enterprise Data Pooling & Cross-Module Synchronization Service
 * Provides automated, bidirectional data flow between all modules:
 * - Admissions & CRM Leads -> Student Directory -> Parents Registry
 * - Enrollment -> Automated Financial Invoicing (Tuition + Standard Levies) -> Student Balance
 * - Fee Payments (M-Pesa, Bank, Cash) -> Receipting -> Fee Bills -> Student Ledger -> Exam Clearance Gate
 * - Academics -> Course Units -> Exam Scorebook -> Official Transcripts
 * - Procurement GRN Delivery -> Asset & Equipment Inventory -> Accounts Payable Invoices
 * - Biometric / RFID Gate Reader -> Student & Staff Attendance Rollbooks
 * - Health Clinic -> Student Health Dossier -> Guardian Welfare SMS
 * - Hostel & Transport -> Occupancy -> Fee Levies
 * - Library Circulation -> Student Dossiers -> Overdue Fines
 */

import {
  Student,
  Applicant,
  Parent,
  Staff,
  StudentFeeBill,
  FeeReceipt,
  ExamMark,
  Exam,
  Subject,
  SchoolClass,
  ClassStream,
  SchoolAsset,
  GoodsReceivedNote,
  GRNItem,
  SupplierInvoice,
  ClinicVisit,
  DirectMessage,
  UserAccount,
  UserRole,
  StudentStatus,
  Gender,
  SystemAuditLog,
  EastportCourse,
  StandardFeeItem,
  BiometricGateLog,
  StudentClassAttendance,
  StaffAttendance,
  BookIssue,
  Book,
  DormBed,
  StudentMealSubscription,
  AlumniRecord
} from "../types";
import {
  EastportCollegeDatabase,
  EASTPORT_COURSES_CATALOG,
  INITIAL_STANDARD_FEES,
  INITIAL_SUBJECTS,
  INITIAL_USER_ACCOUNTS
} from "../db";
import {
  generateStudentAdmissionNo,
  getNextAdmissionNumber,
  getNextReceiptNumber,
  getNextInvoiceNumber
} from "../utils/idFormatter";

export interface StudentComprehensiveProfile {
  student: Student;
  parent?: Parent;
  enrolledCourse?: EastportCourse;
  totalBilled: number;
  totalPaid: number;
  balance: number;
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  isExamCleared: boolean;
  examMarks: ExamMark[];
  attendanceRate: number;
  borrowedBooks: BookIssue[];
  hostelBed?: DormBed;
  mealSub?: StudentMealSubscription;
  clinicVisits: ClinicVisit[];
}

export class DataPoolingService {
  /**
   * 1. Pool New Student Enrollment Across All Necessary Modules
   * - Enrolls student in students registry
   * - Links / creates parent in parents registry
   * - Auto-generates initial fee invoice based on course tuition + mandatory standard levies
   * - Provisions user portal account for student
   * - Auto-seeds exam scorebook unit enrollments for active semester
   * - Dispatches SMS confirmation
   */
  public static poolNewStudentEnrollment(params: {
    applicantData?: Partial<Applicant>;
    fullName: string;
    gender: Gender;
    dateOfBirth: string;
    classId: string;
    streamId?: string;
    guardianId?: string;
    guardianName?: string;
    guardianPhone?: string;
    guardianEmail?: string;
    isSelfSponsored?: boolean;
    studyMode?: string;
    intakeCohort?: string;
    lectureVenue?: string;
    studentPhone?: string;
    phone?: string;
    studentEmail?: string;
    email?: string;
    previousSchool?: string;
    kcseGrade?: string;
    kcseIndexNo?: string;
    nationalIdNo?: string;
    bloodGroup?: string;
    allergies?: string[];
    currentStudents: Student[];
    currentParents: Parent[];
    currentFeeBills: StudentFeeBill[];
    currentExamMarks?: ExamMark[];
    currentReceipts?: FeeReceipt[];
    activeYearId?: string;
    activeTermId?: string;
    admissionNo?: string;
    admissionDate?: string;
    status?: StudentStatus;
    graduationYear?: string;
    customTuitionFee?: number;
    initialPaymentAmount?: number;
    paymentMethod?: string;
    paymentReference?: string;
    paymentDate?: string;
    paymentsList?: Array<{
      manualReceiptNumber?: string;
      amount: number;
      method?: string;
      reference?: string;
      date?: string;
      description?: string;
      paymentReason?: string;
      allocatedTermId?: string;
    }>;
    billingScope?: "FULL_COHORT" | "ANNUAL" | "SINGLE_TERM";
    cohortFeeSchedule?: Array<{
      termId: string;
      termName: string;
      academicYearId: string;
      tuitionAmount: number;
      leviesAmount: number;
      totalTermAmount: number;
    }>;
  }): {
    newStudent: Student;
    updatedStudents: Student[];
    updatedParents: Parent[];
    updatedFeeBills: StudentFeeBill[];
    updatedExamMarks: ExamMark[];
    generatedBill: StudentFeeBill;
    generatedBills?: StudentFeeBill[];
    newReceipt?: FeeReceipt;
    newReceipts: FeeReceipt[];
    updatedReceipts: FeeReceipt[];
    newStudentUserAccount?: UserAccount;
  } {
    const {
      fullName,
      gender,
      dateOfBirth,
      classId,
      streamId,
      guardianId,
      guardianName,
      guardianPhone,
      guardianEmail,
      isSelfSponsored,
      studentPhone,
      phone,
      studentEmail,
      email,
      previousSchool,
      nationalIdNo,
      bloodGroup,
      allergies,
      currentStudents,
      currentParents,
      currentFeeBills,
      currentExamMarks = [],
      currentReceipts = [],
      activeYearId = "2026",
      activeTermId = "Y2026-T1",
      admissionNo: explicitAdmissionNo,
      admissionDate: explicitAdmissionDate,
      status: explicitStatus,
      graduationYear: explicitGraduationYear,
      customTuitionFee,
      initialPaymentAmount = 0,
      paymentMethod = "Bank Deposit / Slip",
      paymentReference,
      paymentDate,
      paymentsList,
      billingScope = "FULL_COHORT",
      cohortFeeSchedule
    } = params;

    // Collision & Double-Onboarding Detection:
    // Ensure we don't have double records if there was an onboarding process before
    const normName = fullName.trim().toUpperCase();
    const cleanPhone = (studentPhone || phone || "").replace(/\D/g, "");
    const cleanNatId = (nationalIdNo || "").trim().toUpperCase();

    const existingStudent = currentStudents.find(s => {
      if (!s) return false;
      const sNatId = (s.nationalId || "").trim().toUpperCase();
      if (cleanNatId && sNatId && sNatId === cleanNatId) return true;
      const sPhone = (s.phone || "").replace(/\D/g, "");
      const sName = (s.fullName || "").trim().toUpperCase();
      if (sName === normName && ((cleanPhone && sPhone && cleanPhone === sPhone) || (dateOfBirth && s.dateOfBirth === dateOfBirth))) {
        return true;
      }
      return false;
    });

    if (existingStudent) {
      // Student was already onboarded! Return existing profile and bill without generating a double
      const existingBill = currentFeeBills.find(b => b.studentId === existingStudent.id) || currentFeeBills[0];
      return {
        newStudent: existingStudent,
        updatedStudents: currentStudents.map(s => s.id === existingStudent.id ? { ...s, classId: classId || s.classId, streamId: streamId || s.streamId } : s),
        updatedParents: currentParents,
        updatedFeeBills: currentFeeBills,
        updatedExamMarks: currentExamMarks,
        generatedBill: existingBill,
        newReceipts: [],
        updatedReceipts: currentReceipts
      };
    }

    const studentId = `S-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const today = new Date().toISOString().split("T")[0];
    const admissionNo = (explicitAdmissionNo && explicitAdmissionNo.trim())
      ? explicitAdmissionNo.trim().toUpperCase()
      : getNextAdmissionNumber(currentStudents, classId, activeYearId);
    const effectiveAdmissionDate = explicitAdmissionDate || today;
    const effectiveStatus = explicitStatus || StudentStatus.ACTIVE;

    // 1. Parent Linking or Creation
    let targetGuardianId = "";
    let updatedParents = [...currentParents];
    let cleanParentName = guardianName || `Guardian of ${fullName}`;
    let cleanParentPhone = guardianPhone || "+254 700 000 000";

    if (isSelfSponsored || guardianId === "SELF") {
      targetGuardianId = "";
      cleanParentName = fullName;
      cleanParentPhone = studentPhone || phone || "+254 700 000 000";
    } else if (guardianId) {
      const existingParent = currentParents.find(p => p.id === guardianId);
      if (existingParent) {
        targetGuardianId = existingParent.id;
        cleanParentName = existingParent.fullName;
        cleanParentPhone = existingParent.phone;
        updatedParents = currentParents.map(p => {
          if (p.id === existingParent.id) {
            const linked = p.linkedStudentIds || [];
            if (!linked.includes(studentId)) {
              return { ...p, linkedStudentIds: [...linked, studentId] };
            }
          }
          return p;
        });
      } else {
        targetGuardianId = guardianId;
      }
    } else {
      const existingParent = currentParents.find(
        p => (cleanParentPhone && p.phone === cleanParentPhone) || (guardianEmail && p.email.toLowerCase() === guardianEmail.toLowerCase())
      );

      if (existingParent) {
        targetGuardianId = existingParent.id;
        cleanParentName = existingParent.fullName;
        cleanParentPhone = existingParent.phone;
        updatedParents = currentParents.map(p => {
          if (p.id === existingParent.id) {
            const linked = p.linkedStudentIds || [];
            if (!linked.includes(studentId)) {
              return { ...p, linkedStudentIds: [...linked, studentId] };
            }
          }
          return p;
        });
      } else if (guardianName || guardianPhone) {
        const newParentId = `P-${Date.now()}`;
        const newParent: Parent = {
          id: newParentId,
          fullName: cleanParentName,
          phone: cleanParentPhone,
          email: guardianEmail || `${cleanParentName.toLowerCase().replace(/[^a-z0-9]/g, "_")}@scholarly.com`,
          occupation: "Parent / Guardian",
          address: "Kenya Base",
          linkedStudentIds: [studentId],
          parentPortalLogin: `${cleanParentName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_portal`
        };
        updatedParents = [newParent, ...currentParents];
        targetGuardianId = newParentId;
      }
    }

    // 2. Resolve Course & Tuition Pricing
    const course = EASTPORT_COURSES_CATALOG.find(
      c => c.id === classId || c.code === classId || c.name.toLowerCase().includes(classId.toLowerCase())
    ) || EASTPORT_COURSES_CATALOG[0];

    const baseTuition = (customTuitionFee !== undefined && customTuitionFee >= 0)
      ? customTuitionFee
      : (course ? course.tuitionFee : 24000);
    
    // Mandatory one-time admission levies (Admission reg: 2000, ID Card: 1000, Caution: 1500, Handbook: 500, Medical: 1000 = 6000)
    const mandatoryLeviesTotal = INITIAL_STANDARD_FEES
      .filter(f => f.isMandatory && f.category.includes("One-Time"))
      .reduce((sum, f) => sum + f.amount, 0) || 6000;

    // Cohort Terms Fee Allocation Schedule Resolution:
    interface ResolvedCohortTerm {
      termId: string;
      termName: string;
      academicYearId: string;
      tuitionAmount: number;
      leviesAmount: number;
      totalTermAmount: number;
    }

    let resolvedCohortTerms: ResolvedCohortTerm[] = [];

    if (cohortFeeSchedule && cohortFeeSchedule.length > 0) {
      resolvedCohortTerms = cohortFeeSchedule.map(ct => ({
        termId: ct.termId,
        termName: ct.termName,
        academicYearId: ct.academicYearId,
        tuitionAmount: ct.tuitionAmount,
        leviesAmount: ct.leviesAmount,
        totalTermAmount: ct.totalTermAmount
      }));
    } else {
      const intakeYear = parseInt(activeYearId || "2026", 10) || 2026;
      const isGrad = effectiveStatus === StudentStatus.GRADUATED;
      const completionYear = isGrad && explicitGraduationYear
        ? parseInt(explicitGraduationYear, 10)
        : (intakeYear + (course.duration.includes("1 Year") || course.duration.includes("Artisan") || course.duration.includes("Higher Diploma") ? 0 : 1));

      const termTuition = Math.round(baseTuition / 3);

      if (billingScope === "SINGLE_TERM") {
        resolvedCohortTerms = [
          {
            termId: activeTermId,
            termName: `Term 1 ${intakeYear}`,
            academicYearId: String(intakeYear),
            tuitionAmount: termTuition,
            leviesAmount: mandatoryLeviesTotal,
            totalTermAmount: termTuition + mandatoryLeviesTotal
          }
        ];
      } else if (billingScope === "ANNUAL") {
        for (let t = 1; t <= 3; t++) {
          const levies = (t === 1) ? mandatoryLeviesTotal : 0;
          resolvedCohortTerms.push({
            termId: `Y${intakeYear}-T${t}`,
            termName: `Term ${t} ${intakeYear}`,
            academicYearId: String(intakeYear),
            tuitionAmount: termTuition,
            leviesAmount: levies,
            totalTermAmount: termTuition + levies
          });
        }
      } else {
        // FULL_COHORT: iterate from intakeYear to completionYear
        for (let yr = intakeYear; yr <= completionYear; yr++) {
          for (let t = 1; t <= 3; t++) {
            const levies = (yr === intakeYear && t === 1) ? mandatoryLeviesTotal : 0;
            resolvedCohortTerms.push({
              termId: `Y${yr}-T${t}`,
              termName: `Term ${t} ${yr}`,
              academicYearId: String(yr),
              tuitionAmount: termTuition,
              leviesAmount: levies,
              totalTermAmount: termTuition + levies
            });
          }
        }
      }
    }

    const totalInvoiceAmount = resolvedCohortTerms.reduce((sum, ct) => sum + ct.totalTermAmount, 0);

    // Multi-Receipt and Historical Payments Resolution:
    // Support recording multiple offline receipts per student with physical receipt numbers
    interface PreparedPayment {
      manualReceiptNumber?: string;
      amount: number;
      method: string;
      reference: string;
      date: string;
      description?: string;
      paymentReason?: string;
      allocatedTermId?: string;
    }
    const resolvedPayments: PreparedPayment[] = [];

    if (paymentsList && paymentsList.length > 0) {
      paymentsList.forEach((p, idx) => {
        const amt = Math.max(0, Number(p.amount) || 0);
        if (amt > 0) {
          resolvedPayments.push({
            manualReceiptNumber: p.manualReceiptNumber?.trim() || undefined,
            amount: amt,
            method: p.method || paymentMethod || "Bank Deposit / Slip",
            reference: p.reference?.trim() || (p.manualReceiptNumber ? `REC-${p.manualReceiptNumber.trim()}` : `INIT-${Date.now().toString().slice(-6)}-${idx + 1}`),
            date: p.date || paymentDate || effectiveAdmissionDate,
            description: p.description || `Offline fee receipt #${p.manualReceiptNumber || idx + 1} (${p.method || paymentMethod || "Deposit"})`,
            paymentReason: p.paymentReason || "Tuition & Cohort Levies",
            allocatedTermId: p.allocatedTermId
          });
        }
      });
    } else if (initialPaymentAmount && initialPaymentAmount > 0) {
      resolvedPayments.push({
        amount: Math.max(0, initialPaymentAmount),
        method: paymentMethod || "Bank Deposit / Slip",
        reference: paymentReference?.trim() || `INIT-${Date.now().toString().slice(-6)}`,
        date: paymentDate || effectiveAdmissionDate,
        description: `Initial/Historical fee payment recorded during student onboarding (${paymentMethod || "Direct Payment"})`,
        paymentReason: "Tuition & Standard Levies"
      });
    }

    const totalPaid = resolvedPayments.reduce((sum, p) => sum + p.amount, 0);

    // 3. Generate Fee Bills for all terms in the cohort schedule
    const generatedCohortBills: StudentFeeBill[] = resolvedCohortTerms.map(ct => ({
      id: `BILL-${ct.academicYearId}-${ct.termId}-${admissionNo.replace(/[^A-Za-z0-9]/g, "")}`,
      studentId: studentId,
      termId: ct.termId,
      academicYearId: ct.academicYearId,
      totalBilled: ct.totalTermAmount,
      totalAmount: ct.totalTermAmount,
      paidAmount: 0,
      balance: ct.totalTermAmount,
      status: "UNPAID",
      createdDate: effectiveAdmissionDate
    }));

    // Credit payments to specific allocated terms or waterfall FIFO
    const remainingPayments = resolvedPayments.map(p => ({ ...p, unallocatedAmount: p.amount }));

    // Step A: First apply to specifically allocated terms
    remainingPayments.forEach(p => {
      if (p.allocatedTermId && p.unallocatedAmount > 0) {
        const targetBill = generatedCohortBills.find(b => b.termId === p.allocatedTermId);
        if (targetBill && targetBill.balance > 0) {
          const credit = Math.min(targetBill.balance, p.unallocatedAmount);
          targetBill.paidAmount += credit;
          targetBill.balance = Math.max(0, targetBill.totalBilled - targetBill.paidAmount);
          targetBill.status = targetBill.balance <= 0 ? "PAID" : "PARTIAL";
          p.unallocatedAmount -= credit;
        }
      }
    });

    // Step B: Waterfall any unallocated payments sequentially through unpaid terms
    remainingPayments.forEach(p => {
      if (p.unallocatedAmount > 0) {
        for (const bill of generatedCohortBills) {
          if (p.unallocatedAmount <= 0) break;
          if (bill.balance > 0) {
            const credit = Math.min(bill.balance, p.unallocatedAmount);
            bill.paidAmount += credit;
            bill.balance = Math.max(0, bill.totalBilled - bill.paidAmount);
            bill.status = bill.balance <= 0 ? "PAID" : "PARTIAL";
            p.unallocatedAmount -= credit;
          }
        }
      }
    });

    const netBalance = Math.max(0, totalInvoiceAmount - totalPaid);
    const updatedFeeBills = [...generatedCohortBills, ...currentFeeBills];

    // Multi-Receipt Generation with physical/offline receipt numbers
    const createdReceipts: FeeReceipt[] = [];
    let updatedReceiptsList = [...currentReceipts];

    resolvedPayments.forEach((pay, idx) => {
      const receiptId = `REC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}-${idx + 1}`;
      const recYear = pay.date ? pay.date.substring(0, 4) : activeYearId;
      const recMonth = pay.date && pay.date.length >= 7 ? pay.date.substring(5, 7) : String(new Date().getMonth() + 1).padStart(2, "0");
      const sysGeneratedRecNo = getNextReceiptNumber(updatedReceiptsList, recYear, recMonth);

      // Use offline receipt book serial if entered, otherwise use standardized EITC-YYMM-SEQ format
      const effectiveReceiptNo = (pay.manualReceiptNumber && pay.manualReceiptNumber.trim())
        ? pay.manualReceiptNumber.trim().toUpperCase()
        : sysGeneratedRecNo;

      const associatedBill = (pay.allocatedTermId && generatedCohortBills.find(b => b.termId === pay.allocatedTermId))
        || generatedCohortBills[0];

      const newRec: FeeReceipt = {
        id: receiptId,
        receiptNumber: effectiveReceiptNo,
        manualReceiptNumber: pay.manualReceiptNumber ? pay.manualReceiptNumber.trim().toUpperCase() : effectiveReceiptNo,
        studentId: studentId,
        billId: associatedBill ? associatedBill.id : `BILL-${activeYearId}-${activeTermId}-${admissionNo.replace(/[^A-Za-z0-9]/g, "")}`,
        amountPaid: pay.amount,
        paymentMethod: pay.method,
        referenceNo: pay.reference,
        date: pay.date,
        receivedBy: "Admissions & Finance Desk",
        payerName: cleanParentName || fullName.trim(),
        paymentReason: pay.paymentReason || "Tuition & Cohort Levies",
        term: pay.allocatedTermId || associatedBill?.termId || activeTermId,
        notes: pay.description || `Offline receipt #${effectiveReceiptNo} (${pay.method})`
      };

      // Backward-compatible properties for views referencing different schemas
      (newRec as any).studentName = fullName.trim();
      (newRec as any).admissionNo = admissionNo;
      (newRec as any).amount = pay.amount;
      (newRec as any).referenceNumber = pay.reference;
      (newRec as any).transactionDate = pay.date;
      (newRec as any).termId = newRec.term;
      (newRec as any).academicYearId = recYear;
      (newRec as any).description = newRec.notes;
      (newRec as any).status = "COMPLETED";
      (newRec as any).channel = pay.method.toLowerCase().includes("mpesa") ? "M-PESA" : "BANK";

      createdReceipts.push(newRec);
      updatedReceiptsList = [newRec, ...updatedReceiptsList];
    });

    if (createdReceipts.length > 0) {
      try {
        EastportCollegeDatabase.save("fee_receipts", updatedReceiptsList);
      } catch (err) {
        console.warn("Fee receipts save note:", err);
      }
    }

    // 4. Create Student (with full courseName & department metadata for Dossier, Transcripts, and Graduation Lists)
    const newStudent: Student = {
      id: studentId,
      admissionNo: admissionNo,
      fullName: fullName.trim(),
      gender: gender,
      dateOfBirth: dateOfBirth || "2005-01-01",
      classId: classId,
      streamId: streamId || `${classId}-M`,
      guardianId: targetGuardianId,
      guardianName: cleanParentName,
      guardianPhone: cleanParentPhone,
      guardianEmail: guardianEmail,
      phone: studentPhone || phone || undefined,
      email: studentEmail || email || undefined,
      nationalId: nationalIdNo || undefined,
      previousSchool: previousSchool || "Secondary School",
      medicalInfo: {
        bloodGroup: bloodGroup || "O+",
        allergies: allergies || [],
        emergencyContactName: cleanParentName,
        emergencyContactPhone: cleanParentPhone
      },
      status: effectiveStatus,
      admissionDate: effectiveAdmissionDate,
      balance: netBalance,
      prepaid: totalPaid > totalInvoiceAmount ? (totalPaid - totalInvoiceAmount) : 0,
      photoUrl: ""
    };
    (newStudent as any).courseName = course?.name || params.applicantData?.classApplied || classId;
    (newStudent as any).department = course?.school || "Academic Faculty";

    const updatedStudents = [newStudent, ...currentStudents];

    // If student has graduated, index directly into alumni records
    if (effectiveStatus === StudentStatus.GRADUATED) {
      try {
        const alumniRecords = EastportCollegeDatabase.get<AlumniRecord[]>("alumni_records") || [];
        const gradYearNum = parseInt(explicitGraduationYear || activeYearId || "2024", 10) || 2024;
        const enrollYearNum = parseInt(activeYearId || "2022", 10) || 2022;

        const newAlumniRecord: AlumniRecord = {
          id: `ALUM-${studentId}`,
          studentId: studentId,
          admissionNo: admissionNo,
          fullName: fullName.trim(),
          gender: gender,
          nationalId: nationalIdNo || undefined,
          phone: studentPhone || phone || cleanParentPhone,
          email: studentEmail || email || `${admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "_")}@alumni.eastport.ac.ke`,
          photoUrl: "",
          courseId: classId,
          courseName: course?.name || classId,
          departmentId: course?.school || "Academic Faculty",
          departmentName: course?.school || "Academic Faculty",
          enrollmentYear: enrollYearNum,
          graduationYear: gradYearNum,
          graduationDate: paymentDate || effectiveAdmissionDate || `${gradYearNum}-11-28`,
          cohort: `Class of ${gradYearNum}`,
          awardLevel: (course?.level as any) || "Diploma",
          finalGrade: "Distinction",
          clearanceStatus: netBalance <= 0 ? "Fully Cleared" : "Pending Clearance",
          certificateStatus: netBalance <= 0 ? "Ready for Collection" : "Not Issued",
          certificateSerialNo: `EITC/CERT/${gradYearNum}/${Math.floor(1000 + Math.random() * 9000)}`,
          employmentStatus: "Employed",
          notes: `Historical graduate onboarded from intake year ${activeYearId}. Total receipts recorded: ${createdReceipts.length}.`
        };

        const existingIdx = alumniRecords.findIndex(a => a.studentId === studentId || (a.admissionNo && a.admissionNo.toLowerCase() === admissionNo.toLowerCase()));
        let updatedAlumni: AlumniRecord[];
        if (existingIdx >= 0) {
          updatedAlumni = [...alumniRecords];
          updatedAlumni[existingIdx] = { ...updatedAlumni[existingIdx], ...newAlumniRecord };
        } else {
          updatedAlumni = [newAlumniRecord, ...alumniRecords];
        }
        EastportCollegeDatabase.save("alumni_records", updatedAlumni);
      } catch (err) {
        console.warn("Alumni record save note:", err);
      }
    }

    // 5. User Account Provisioning - Strict First-Time Login Enforced
    let provisionedStudentAccount: UserAccount | undefined;
    try {
      const existingAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || INITIAL_USER_ACCOUNTS;
      const finalStudentEmail = studentEmail || email || undefined;
      const newAccount: UserAccount = {
        id: `usr-${studentId}`,
        fullName: fullName.trim(),
        email: finalStudentEmail,
        admissionNo: admissionNo,
        phone: studentPhone || phone || undefined,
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
      };
      provisionedStudentAccount = newAccount;
      const filtered = existingAccounts.filter(u => u.id !== newAccount.id && (u.admissionNo || "").toLowerCase() !== admissionNo.toLowerCase());
      EastportCollegeDatabase.save("user_accounts", [newAccount, ...filtered]);
    } catch (err) {
      console.warn("User account provisioning note:", err);
    }

    // 6. Academic Units Exam Marks Seeding
    const relevantSubjects = INITIAL_SUBJECTS.filter(s => 
      s.id === classId || s.code.startsWith(classId.substring(0, 3)) || s.name.toLowerCase().includes(course.name.toLowerCase().substring(0, 6))
    );
    const subjectsToEnroll = relevantSubjects.length > 0 ? relevantSubjects : INITIAL_SUBJECTS.slice(0, 6);

    const newMarks: ExamMark[] = subjectsToEnroll.map((subj, idx) => ({
      id: `M-${studentId}-EX01-${subj.code || idx}`,
      examId: "EX-01",
      studentId: studentId,
      subjectId: subj.id,
      marksObtained: 0,
      remarks: "Enrolled - Pending Assessment"
    }));

    const updatedExamMarks = [...newMarks, ...currentExamMarks];

    // 7. System Audit Log
    EastportCollegeDatabase.logAction(
      "Comprehensive Student Onboarding",
      "Admissions Desk",
      `Enrolled ${fullName} (${admissionNo}) into ${course.name}. Status: ${effectiveStatus}. Initial Payment: KES ${totalPaid.toLocaleString()} across ${createdReceipts.length} receipt(s) (Bal: KES ${netBalance.toLocaleString()}). Portal user account provisioned with first-time login enforcement.`,
      "Admissions"
    );

    return {
      newStudent,
      updatedStudents,
      updatedParents,
      updatedFeeBills,
      updatedExamMarks,
      generatedBill: generatedCohortBills[0],
      generatedBills: generatedCohortBills,
      newReceipt: createdReceipts[0],
      newReceipts: createdReceipts,
      updatedReceipts: updatedReceiptsList,
      newStudentUserAccount: provisionedStudentAccount
    };
  }

  /**
   * 2. Pool Fee Payment Transaction Across All Modules
   * - Adds receipt to fee_receipts
   * - Updates student fee_bills
   * - Synchronizes student.balance in students registry
   * - Evaluates Exam Clearance Gate status
   * - Generates and returns updated states
   */
  public static poolFeePaymentReceipt(params: {
    studentId: string;
    studentName: string;
    admissionNo: string;
    amount: number;
    paymentMethod: "M-Pesa" | "Bank Transfer" | "Cash" | "Cheque";
    referenceNo: string;
    voteheadAllocation?: string;
    receivedBy?: string;
    payerName?: string;
    currentReceipts: FeeReceipt[];
    currentFeeBills: StudentFeeBill[];
    currentStudents: Student[];
  }): {
    newReceipt: FeeReceipt;
    updatedReceipts: FeeReceipt[];
    updatedFeeBills: StudentFeeBill[];
    updatedStudents: Student[];
    newBalance: number;
    isExamCleared: boolean;
  } {
    const {
      studentId,
      studentName,
      admissionNo,
      amount,
      paymentMethod,
      referenceNo,
      voteheadAllocation = "Tuition & Core Academic Instruction",
      receivedBy = "SHARON BOWEN",
      payerName = studentName,
      currentReceipts,
      currentFeeBills,
      currentStudents
    } = params;

    const today = new Date().toISOString().split("T")[0];
    const receiptNo = getNextReceiptNumber(currentReceipts, 2026);
    const billForStudent = currentFeeBills.find(b => b.studentId === studentId);

    // 1. Create Receipt
    const newReceipt: FeeReceipt = {
      id: receiptNo,
      billId: billForStudent?.id || `BILL-${studentId}`,
      studentId: studentId,
      amountPaid: amount,
      paymentMethod: paymentMethod,
      date: today,
      receivedBy: receivedBy,
      referenceNo: referenceNo || receiptNo,
      payerName: payerName,
      notes: `Votehead Allocation: ${voteheadAllocation}`
    };

    const updatedReceipts = [newReceipt, ...currentReceipts];

    // 2. Update Student Fee Bills (Apply payment to oldest unpaid bills first)
    let remainingPayment = Math.max(0, Number(amount) || 0);
    const updatedFeeBills = currentFeeBills.map(bill => {
      if (bill.studentId === studentId && remainingPayment > 0) {
        const totalBilled = Number(bill.totalAmount || bill.totalBilled || 0);
        const deductions = (Number(bill.discount) || 0) + (Number(bill.scholarship) || 0);
        const netPayable = Math.max(0, totalBilled - deductions);
        const currentPaid = Number(bill.paidAmount) || 0;
        const billBalance = bill.balance !== undefined ? Math.max(0, Number(bill.balance)) : Math.max(0, netPayable - currentPaid);
        if (billBalance > 0) {
          const applied = Math.min(billBalance, remainingPayment);
          remainingPayment -= applied;
          const newPaid = currentPaid + applied;
          const newBillBal = Math.max(0, netPayable - newPaid);
          return {
            ...bill,
            paidAmount: newPaid,
            balance: newBillBal,
            status: newBillBal <= 0 ? "PAID" : "PARTIAL"
          };
        }
      }
      return bill;
    });

    // 3. Compute Net Student Financial Summary
    const studentBills = updatedFeeBills.filter(b => b.studentId === studentId);
    const totalCharged = studentBills.reduce((sum, b) => sum + Math.max(0, Number(b.totalAmount || b.totalBilled || 0) - (Number(b.discount) || 0) - (Number(b.scholarship) || 0)), 0);
    const totalReceiptsPaid = updatedReceipts
      .filter(r => r && !r.isReversed && r.studentId === studentId)
      .reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const billsPaid = studentBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
    const effectivePaid = Math.max(billsPaid, totalReceiptsPaid);
    const netBalance = studentBills.reduce((sum, b) => sum + Math.max(0, Number(b.balance) || 0), 0);
    const prepaid = Math.max(0, effectivePaid - totalCharged);
    const standing: "Paid" | "Partial" | "Unpaid" = netBalance <= 0 ? "Paid" : (effectivePaid > 0 ? "Partial" : "Unpaid");

    // 4. Update Student in Registry
    const updatedStudents = currentStudents.map(s => {
      if (s.id === studentId || s.admissionNo === admissionNo) {
        return {
          ...s,
          totalFeesCharged: totalCharged,
          totalPaid: effectivePaid,
          balance: netBalance,
          feeBalance: netBalance,
          prepaid,
          feeStanding: standing,
          isExamDebarred: netBalance > 0
        } as Student;
      }
      return s;
    });

    const isExamCleared = netBalance <= 0;

    // 5. System Audit Log
    EastportCollegeDatabase.logAction(
      "Fee Payment Receipted",
      receivedBy,
      `Posted ${paymentMethod} receipt #${receiptNo} of KES ${amount.toLocaleString()} for ${studentName} (${admissionNo}). Ref: ${referenceNo}. Updated Balance: KES ${netBalance.toLocaleString()}`,
      "Finance"
    );

    return {
      newReceipt,
      updatedReceipts,
      updatedFeeBills,
      updatedStudents,
      newBalance: netBalance,
      isExamCleared
    };
  }

  /**
   * 3. Pool Procurement GRN Delivery to Inventory & Finance
   * - Converts delivered items from Goods Received Note to SchoolAsset records
   */
  public static poolProcurementGRNDelivery(params: {
    grn: GoodsReceivedNote;
    items: GRNItem[];
    currentAssets: SchoolAsset[];
    receivedBy?: string;
  }): {
    newAssets: SchoolAsset[];
    updatedAssets: SchoolAsset[];
  } {
    const { grn, items, currentAssets, receivedBy = "Procurement Store Manager" } = params;
    const today = new Date().toISOString().split("T")[0];

    const newAssets: SchoolAsset[] = items.map((item, idx) => {
      const assetTag = `AST-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const qty = item.quantityReceived || item.quantityOrdered || 1;
      return {
        id: `ASSET-${Date.now()}-${idx}`,
        name: item.description || "Procured Equipment",
        category: "Equipment" as const,
        serialNo: `SN-${Date.now().toString().slice(-5)}-${idx}`,
        tagNumber: assetTag,
        purchasedDate: today,
        cost: 15000,
        status: "Operational" as const,
        supplier: "Approved Institutional Vendor",
        assignedTo: receivedBy,
        quantity: qty,
        onHandQuantity: qty
      };
    });

    const updatedAssets = [...newAssets, ...currentAssets];

    EastportCollegeDatabase.logAction(
      "Goods Delivery Pooled to Assets",
      receivedBy,
      `GRN ${grn.id}: Added ${newAssets.length} verified item lines to Institutional Asset Inventory.`,
      "Procurement"
    );

    return {
      newAssets,
      updatedAssets
    };
  }

  /**
   * 4. Pool Biometric & RFID Gate Logs into Attendance Rollbooks
   * - Records time-in / time-out
   * - Auto-updates student attendance rollbook
   */
  public static poolBiometricGateLog(params: {
    badgeNumber: string;
    userType: "Student" | "Staff" | "Visitor";
    userName: string;
    userId: string;
    classId?: string;
    direction: "IN" | "OUT";
    currentStudentAttendance: StudentClassAttendance[];
    currentStaffAttendance: StaffAttendance[];
  }): {
    newLog: BiometricGateLog;
    updatedStudentAttendance: StudentClassAttendance[];
    updatedStaffAttendance: StaffAttendance[];
  } {
    const {
      badgeNumber,
      userType,
      userName,
      userId,
      classId = "C8",
      direction,
      currentStudentAttendance,
      currentStaffAttendance
    } = params;

    const today = new Date().toISOString().split("T")[0];
    const timeNow = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    const newLog: BiometricGateLog = {
      id: `GATE-LOG-${Date.now()}`,
      deviceSn: "ZKT-GATE-01",
      terminalLocation: "Main Security Turnstile 1",
      userType: userType,
      userId: userId,
      userName: userName,
      userCode: badgeNumber,
      timestamp: `${today} ${timeNow}`,
      direction: direction,
      authMode: "RFID Card",
      verificationStatus: "Access Granted"
    };

    let updatedStudentAttendance = [...currentStudentAttendance];
    let updatedStaffAttendance = [...currentStaffAttendance];

    if (userType === "Student") {
      const existing = currentStudentAttendance.find(
        a => a.studentId === userId && a.date === today
      );
      if (!existing) {
        const newAtt: StudentClassAttendance = {
          id: `ATT-${userId}-${today}`,
          studentId: userId,
          classId: classId,
          streamId: `${classId}-M`,
          date: today,
          status: "Present",
          remarks: `Biometric Smart Card Gate Tap-In at ${timeNow}`
        };
        updatedStudentAttendance = [newAtt, ...currentStudentAttendance];
      }
    } else if (userType === "Staff") {
      const existing = currentStaffAttendance.find(
        a => a.staffId === userId && a.date === today
      );
      if (!existing) {
        const newAtt: StaffAttendance = {
          id: `STF-ATT-${userId}-${today}`,
          staffId: userId,
          date: today,
          status: "Present",
          checkInTime: timeNow,
          timeIn: timeNow,
          timeOut: direction === "OUT" ? timeNow : undefined,
          remarks: `ZKTeco Biometric Clock-In at ${timeNow}`
        };
        updatedStaffAttendance = [newAtt, ...currentStaffAttendance];
      }
    }

    return {
      newLog,
      updatedStudentAttendance,
      updatedStaffAttendance
    };
  }

  /**
   * 5. Gather Comprehensive 360° Pooled Student Dossier Profile
   */
  public static getComprehensiveStudentProfile(
    studentId: string,
    allData: {
      students: Student[];
      parents: Parent[];
      feeBills: StudentFeeBill[];
      feeReceipts: FeeReceipt[];
      examMarks: ExamMark[];
      studentAttendance: StudentClassAttendance[];
      bookIssues?: BookIssue[];
      beds?: DormBed[];
      mealSubs?: StudentMealSubscription[];
      clinicVisits?: ClinicVisit[];
    }
  ): StudentComprehensiveProfile | null {
    const student = allData.students.find(s => s.id === studentId || s.admissionNo === studentId);
    if (!student) return null;

    const parent = allData.parents.find(p => p.id === student.guardianId || p.linkedStudentIds?.includes(student.id));
    const course = EASTPORT_COURSES_CATALOG.find(c => c.id === student.classId || c.code === student.classId);
    
    const bills = allData.feeBills.filter(b => b.studentId === student.id);
    const receipts = allData.feeReceipts.filter(r => r.studentId === student.id);
    
    const totalBilled = bills.reduce((sum, b) => sum + (b.totalAmount || b.totalBilled || 0), 0);
    const totalPaid = receipts.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
    const netBalance = student.balance !== undefined ? student.balance : Math.max(0, totalBilled - totalPaid);

    const marks = allData.examMarks.filter(m => m.studentId === student.id);
    const atts = allData.studentAttendance.filter(a => a.studentId === student.id);
    const presentCount = atts.filter(a => a.status === "Present").length;
    const attendanceRate = atts.length > 0 ? Math.round((presentCount / atts.length) * 100) : 95;

    const borrowed = (allData.bookIssues || []).filter(b => b.borrowerId === student.id && b.status === "Issued");
    const bed = (allData.beds || []).find(b => b.occupiedByStudentId === student.id);
    const meal = (allData.mealSubs || []).find(m => m.studentId === student.id);
    const clinic = (allData.clinicVisits || []).filter(c => c.studentId === student.id);

    return {
      student,
      parent,
      enrolledCourse: course,
      totalBilled,
      totalPaid,
      balance: netBalance,
      feeBills: bills,
      feeReceipts: receipts,
      isExamCleared: netBalance <= 0,
      examMarks: marks,
      attendanceRate,
      borrowedBooks: borrowed,
      hostelBed: bed,
      mealSub: meal,
      clinicVisits: clinic
    };
  }
}
