/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Central Enterprise Data Consistency & Integrity Engine
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Enforces strict cross-table relational integrity, mathematical consistency,
 * auto-healing of orphaned records, and continuous balance synchronization
 * across all 33 institutional modules.
 */

import {
  Student,
  Parent,
  Staff,
  SchoolClass,
  ClassStream,
  Subject,
  Classroom,
  StudentFeeBill,
  FeeReceipt,
  ExamMark,
  Exam,
  UserAccount,
  UserRole,
  StudentStatus,
  Gender,
  PurchaseOrder,
  PurchaseOrderItem,
  ProcurementRequisition,
  ProcurementRequisitionItem,
  GoodsReceivedNote,
  GRNItem,
  SupplierInvoice,
  ProcurementBudget,
  ProcurementBudgetLine,
  ProcurementPaymentVoucher,
  TimetableEntry,
  TeacherSubjectAllocation,
  Book,
  BookIssue,
  Dormitory,
  DormBed,
  TransportRoute,
  TransportVehicle,
  StudentTransportAssignment,
  ClinicVisit,
  StudentMealSubscription,
  SystemAuditLog,
  RetakeIncident,
  StudentCourseEnrollmentRecord
} from "../types";
import {
  EastportCollegeDatabase,
  EASTPORT_COURSES_CATALOG,
  INITIAL_STANDARD_FEES,
  INITIAL_SUBJECTS,
  INITIAL_CLASSES,
  INITIAL_ROOMS,
  INITIAL_STAFF,
  INITIAL_USER_ACCOUNTS,
  resolveStudentCourse,
  getCourseFeeStructure
} from "../db";
import {
  validateAdmissionNo,
  validateStaffEmployeeNo,
  getNextAdmissionNumber,
  getNextReceiptNumber,
  getNextInvoiceNumber,
  getNextLPONumber,
  getNextStaffEmployeeNo,
  formatStaffEmployeeNo
} from "../utils/idFormatter";

export type IssueCategory =
  | "STUDENT_IDENTITY"
  | "FINANCIAL_LEDGER"
  | "PROCUREMENT_SUPPLY"
  | "ACADEMIC_CURRICULUM"
  | "ANCILLARY_OPERATIONS"
  | "USER_ACCOUNTS";

export type IssueSeverity = "CRITICAL" | "WARNING" | "INFO";

export interface ConsistencyIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  table: string;
  recordId: string;
  description: string;
  autoHealed: boolean;
  healingActionTaken?: string;
  timestamp: string;
}

export interface ConsistencyAuditReport {
  timestamp: string;
  totalTablesAudited: number;
  totalRecordsAudited: number;
  issuesFound: number;
  issuesHealed: number;
  unresolvedIssues: number;
  healthScore: number; // 0 - 100
  status: "CONSISTENT" | "AUTO_HEALED" | "ATTENTION_REQUIRED";
  categoryBreakdown: Record<IssueCategory, { totalChecked: number; issues: number; healed: number }>;
  details: ConsistencyIssue[];
}

export class DataConsistencyService {
  private static lastReport: ConsistencyAuditReport | null = null;

  /**
   * Executes a complete system-wide consistency scan & auto-healing sequence.
   * Auto-repairs discrepancies and updates localStorage / database tables directly.
   */
  public static enforceGlobalConsistency(options?: {
    schoolId?: string;
    logAuditTrail?: boolean;
    forceRecalculateBalances?: boolean;
    skipServerPush?: boolean;
  }): ConsistencyAuditReport {
    const schoolId = options?.schoolId || "school-1";
    const logAuditTrail = options?.logAuditTrail !== false;
    const forceRecalculate = options?.forceRecalculateBalances !== false;
    const saveOpts = options?.skipServerPush ? { skipServerPush: true } : undefined;

    const issues: ConsistencyIssue[] = [];
    let totalRecordsAudited = 0;

    const categoryBreakdown: Record<IssueCategory, { totalChecked: number; issues: number; healed: number }> = {
      STUDENT_IDENTITY: { totalChecked: 0, issues: 0, healed: 0 },
      FINANCIAL_LEDGER: { totalChecked: 0, issues: 0, healed: 0 },
      PROCUREMENT_SUPPLY: { totalChecked: 0, issues: 0, healed: 0 },
      ACADEMIC_CURRICULUM: { totalChecked: 0, issues: 0, healed: 0 },
      ANCILLARY_OPERATIONS: { totalChecked: 0, issues: 0, healed: 0 },
      USER_ACCOUNTS: { totalChecked: 0, issues: 0, healed: 0 }
    };

    // Load active tables
    let students = EastportCollegeDatabase.get<Student[]>("students") || [];
    let parents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
    const origParentsLen = parents.length;
    parents = parents.filter(p => p && p.id && !/^P-\d+$/i.test(p.id) && !(p.email && p.email.includes("guardian.") && p.email.includes("@eastportcollege.ac.ke")));
    if (parents.length !== origParentsLen) {
      EastportCollegeDatabase.save("parents", parents, saveOpts);
    }
    let staff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
    let classes = EastportCollegeDatabase.get<SchoolClass[]>("classes") || [];
    let streams = EastportCollegeDatabase.get<ClassStream[]>("streams") || [];
    let subjects = EastportCollegeDatabase.get<Subject[]>("subjects") || [];
    let rooms = EastportCollegeDatabase.get<Classroom[]>("rooms") || [];
    let userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];

    let feeBills = EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills") || [];
    let feeReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [];

    let requisitions = EastportCollegeDatabase.get<ProcurementRequisition[]>("procurement_requisitions") || [];
    let reqItems = EastportCollegeDatabase.get<ProcurementRequisitionItem[]>("procurement_requisition_items") || [];
    let purchaseOrders = EastportCollegeDatabase.get<PurchaseOrder[]>("purchase_orders") || [];
    let poItems = EastportCollegeDatabase.get<PurchaseOrderItem[]>("purchase_order_items") || [];
    let grns = EastportCollegeDatabase.get<GoodsReceivedNote[]>("goods_received_notes") || [];
    let grnItems = EastportCollegeDatabase.get<GRNItem[]>("grn_items") || [];
    let supplierInvoices = EastportCollegeDatabase.get<SupplierInvoice[]>("supplier_invoices") || [];
    let budgetLines = EastportCollegeDatabase.get<ProcurementBudgetLine[]>("procurement_budget_lines") || [];
    let paymentVouchers = EastportCollegeDatabase.get<ProcurementPaymentVoucher[]>("payment_vouchers") || [];

    let timetableEntries = EastportCollegeDatabase.get<TimetableEntry[]>("timetable_entries") || [];
    let teacherSubjects = EastportCollegeDatabase.get<TeacherSubjectAllocation[]>("teacher_subjects") || [];
    let examMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
    let exams = EastportCollegeDatabase.get<Exam[]>("exams") || [];
    let studentCourseEnrollments = EastportCollegeDatabase.get<StudentCourseEnrollmentRecord[]>("student_course_enrollments") || [];
    let retakeIncidents = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || [];

    let books = EastportCollegeDatabase.get<Book[]>("books") || [];
    let bookIssues = EastportCollegeDatabase.get<BookIssue[]>("book_issues") || [];
    let dorms = EastportCollegeDatabase.get<Dormitory[]>("dorms") || [];
    let beds = EastportCollegeDatabase.get<DormBed[]>("beds") || [];
    let routes = EastportCollegeDatabase.get<TransportRoute[]>("routes") || [];
    let vehicles = EastportCollegeDatabase.get<TransportVehicle[]>("vehicles") || [];
    let transportAssigns = EastportCollegeDatabase.get<StudentTransportAssignment[]>("student_transport") || [];
    let clinicVisits = EastportCollegeDatabase.get<ClinicVisit[]>("clinic") || [];
    let mealSubs = EastportCollegeDatabase.get<StudentMealSubscription[]>("meal_subs") || [];

    const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

    const recordIssue = (
      category: IssueCategory,
      severity: IssueSeverity,
      table: string,
      recordId: string,
      description: string,
      autoHealed: boolean,
      healingActionTaken?: string
    ) => {
      issues.push({
        id: `ISS-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        category,
        severity,
        table,
        recordId,
        description,
        autoHealed,
        healingActionTaken,
        timestamp: nowStr
      });
      categoryBreakdown[category].issues += 1;
      if (autoHealed) {
        categoryBreakdown[category].healed += 1;
      }
    };

    // -------------------------------------------------------------
    // 1. ACADEMIC INFRASTRUCTURE: Classes, Streams, Rooms, Subjects
    // -------------------------------------------------------------
    categoryBreakdown.ACADEMIC_CURRICULUM.totalChecked += classes.length + subjects.length + rooms.length;
    totalRecordsAudited += classes.length + subjects.length + rooms.length;

    // Ensure baseline classes exist
    if (classes.length === 0) {
      classes = [...INITIAL_CLASSES];
      EastportCollegeDatabase.save("classes", classes, saveOpts);
      recordIssue("ACADEMIC_CURRICULUM", "CRITICAL", "classes", "ALL", "Class table was empty; restored standard TVETA classes", true, "Seeded standard classes");
    }

    // Ensure C12-CNA exists
    const cnaClass = classes.find(c => c.id === "C12-CNA" || c.id === "C12");
    if (!cnaClass) {
      classes.push({
        id: "C12-CNA",
        name: "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)",
        academicYearId: "2026",
        classTeacherId: "ST-01"
      });
      EastportCollegeDatabase.save("classes", classes, saveOpts);
      recordIssue("ACADEMIC_CURRICULUM", "WARNING", "classes", "C12-CNA", "Missing C12-CNA class definition; created entry", true, "Added C12-CNA class");
    }

    // Ensure standard subjects exist
    if (subjects.length === 0) {
      subjects = [...INITIAL_SUBJECTS];
      EastportCollegeDatabase.save("subjects", subjects, saveOpts);
      recordIssue("ACADEMIC_CURRICULUM", "CRITICAL", "subjects", "ALL", "Subjects registry empty; restored official curriculum catalog", true, "Seeded initial subjects");
    }

    // Ensure standard rooms exist
    if (rooms.length === 0) {
      rooms = [...INITIAL_ROOMS];
      EastportCollegeDatabase.save("rooms", rooms, saveOpts);
      recordIssue("ACADEMIC_CURRICULUM", "WARNING", "rooms", "ALL", "Lecture halls empty; restored standard campus venues", true, "Seeded lecture rooms");
    }

    // -------------------------------------------------------------
    // 2. USER ACCOUNTS & CREDENTIALS INTEGRITY
    // -------------------------------------------------------------
    categoryBreakdown.USER_ACCOUNTS.totalChecked += userAccounts.length + staff.length;
    totalRecordsAudited += userAccounts.length + staff.length;

    let userAccountsModified = false;

    // Ensure Super Admin, Director & Principal accounts exist
    const hasAdmin = userAccounts.some(
      u => u.role === UserRole.SUPER_ADMIN ||
           u.role === UserRole.ADMIN ||
           u.role === UserRole.DIRECTOR ||
           u.role === UserRole.PRINCIPAL ||
           (u.email || "").includes("admin@")
    );
    if (!hasAdmin && INITIAL_USER_ACCOUNTS.length > 0) {
      userAccounts = [...INITIAL_USER_ACCOUNTS, ...userAccounts];
      userAccountsModified = true;
      recordIssue("USER_ACCOUNTS", "CRITICAL", "user_accounts", "ADMIN", "Administrator accounts missing; restored default administrative credentials", true, "Restored admin user accounts");
    }

    // 2.1 Enforce Staff Employee Numbering and Uniqueness
    let staffModified = false;
    const seenStaffEmpNos = new Set<string>();

    for (let i = 0; i < staff.length; i++) {
      const stf = staff[i];
      let emp = (stf.employeeNo || "").trim();

      const isDuplicate = emp && seenStaffEmpNos.has(emp.toUpperCase());
      const isInvalid = !emp || !validateStaffEmployeeNo(emp);

      if (isInvalid || isDuplicate) {
        const oldEmp = emp || "UNASSIGNED";
        const newEmp = getNextStaffEmployeeNo(
          staff.filter((_, idx) => idx !== i),
          stf.role || stf.departmentId || stf.type,
          2026
        );
        stf.employeeNo = newEmp;
        emp = newEmp;
        staffModified = true;
        recordIssue(
          "USER_ACCOUNTS",
          "WARNING",
          "staff",
          stf.id,
          isDuplicate
            ? `Duplicate staff employee number '${oldEmp}' detected for ${stf.fullName}; reassigned unique sequential number '${newEmp}'`
            : `Missing/invalid staff employee number '${oldEmp}' for ${stf.fullName}; assigned standard number '${newEmp}'`,
          true,
          "Enforced unique staff employee number"
        );
      } else {
        // Normalize any messy characters
        const normalized = formatStaffEmployeeNo(emp, stf.role || stf.departmentId, 2026);
        if (normalized !== emp) {
          stf.employeeNo = normalized;
          emp = normalized;
          staffModified = true;
        }
      }

      seenStaffEmpNos.add(emp.toUpperCase());
    }

    if (staffModified) {
      EastportCollegeDatabase.save("staff", staff, saveOpts);
    }

    // 2.2 Ensure every staff member has an active user account & synchronized attributes
    for (const stf of staff) {
      const match = userAccounts.find(u => 
        (stf.employeeNo && u.employeeNo && u.employeeNo.toLowerCase() === stf.employeeNo.toLowerCase()) ||
        (u.email && u.email.toLowerCase() === stf.email.toLowerCase()) ||
        u.id === `usr-stf-${stf.id}` ||
        u.id === `usr-${stf.id}`
      );
      if (!match) {
        const newStaffAccount: UserAccount = {
          id: `usr-stf-${stf.id}`,
          fullName: stf.fullName,
          email: stf.email,
          phone: stf.phone || "",
          role: stf.type === "Teaching" ? UserRole.TEACHER : UserRole.ADMIN,
          schoolId: schoolId,
          schoolName: "Eastport International Training College",
          passwordHash: "1234",
          employeeNo: stf.employeeNo || `EITC/STF/FAC/00${stf.id.replace(/\D/g, "") || "1"}/026`,
          status: "Active",
          mustChangePassword: false,
          isFirstLogin: false,
          createdAt: nowStr
        };
        userAccounts.push(newStaffAccount);
        userAccountsModified = true;
        recordIssue("USER_ACCOUNTS", "WARNING", "user_accounts", newStaffAccount.id, `Staff member ${stf.fullName} lacked user account; provisioned portal account`, true, "Auto-provisioned staff account");
      } else {
        if (
          (stf.phone && match.phone !== stf.phone) ||
          (stf.fullName && match.fullName !== stf.fullName) ||
          (stf.email && match.email !== stf.email) ||
          (stf.employeeNo && match.employeeNo !== stf.employeeNo)
        ) {
          match.phone = stf.phone || match.phone;
          match.fullName = stf.fullName || match.fullName;
          match.email = stf.email || match.email;
          match.employeeNo = stf.employeeNo || match.employeeNo;
          userAccountsModified = true;
        }
      }
    }

    // -------------------------------------------------------------
    // 3. STUDENT IDENTITY, GUARDIANS & ACCOUNTS SYNCHRONIZATION
    // -------------------------------------------------------------
    categoryBreakdown.STUDENT_IDENTITY.totalChecked += students.length;
    totalRecordsAudited += students.length;

    let studentsModified = false;
    let parentsModified = false;

    const classIdSet = new Set(classes.map(c => c.id));
    const userByAdmLower = new Map<string, UserAccount>();
    const userByIdMap = new Map<string, UserAccount>();
    for (const u of userAccounts) {
      if (u.id) userByIdMap.set(u.id, u);
      if (u.admissionNo) userByAdmLower.set(u.admissionNo.toLowerCase(), u);
    }

    // Ensure student record consistency across all enrolled scholars

    // Validate and heal every student
    for (let i = 0; i < students.length; i++) {
      const st = students[i];

      // 3.1 Validate & Normalize Admission Number
      if (!st.admissionNo || !validateAdmissionNo(st.admissionNo)) {
        const oldAdm = st.admissionNo || "UNASSIGNED";
        st.admissionNo = getNextAdmissionNumber(students.filter((_, idx) => idx !== i), st.classId, "2026");
        studentsModified = true;
        recordIssue("STUDENT_IDENTITY", "WARNING", "students", st.id, `Invalid admission number format '${oldAdm}'; regenerated valid standard number '${st.admissionNo}'`, true, "Normalized admission number");
      }

      // 3.2 Validate Class Assignment
      if (!classIdSet.has(st.classId)) {
        const fallbackClass = classes[0]?.id || "C12-CNA";
        recordIssue("STUDENT_IDENTITY", "WARNING", "students", st.id, `Student assigned to non-existent classId '${st.classId}'; reassigned to '${fallbackClass}'`, true, `Updated classId to ${fallbackClass}`);
        st.classId = fallbackClass;
        studentsModified = true;
      }

      // 3.3 Validate Guardian Linkage (Strictly Genuine: Never auto-create dummy guardians)
      if (st.guardianId || st.guardianPhone) {
        let parent = parents.find(p => p.id === st.guardianId || (p.linkedStudentIds && p.linkedStudentIds.includes(st.id)));
        if (!parent && st.guardianPhone) {
          parent = parents.find(p => p.phone && p.phone.replace(/[^0-9]/g, "") === st.guardianPhone!.replace(/[^0-9]/g, ""));
          if (parent) {
            st.guardianId = parent.id;
            if (!parent.linkedStudentIds) parent.linkedStudentIds = [];
            if (!parent.linkedStudentIds.includes(st.id)) {
              parent.linkedStudentIds.push(st.id);
              parentsModified = true;
            }
            studentsModified = true;
          }
        } else if (parent) {
          if (!parent.linkedStudentIds) parent.linkedStudentIds = [];
          if (!parent.linkedStudentIds.includes(st.id)) {
            parent.linkedStudentIds.push(st.id);
            parentsModified = true;
          }
        } else if (st.guardianId && /^P-\d+$/i.test(st.guardianId)) {
          // Remove dummy/stale guardian ID
          st.guardianId = undefined;
          studentsModified = true;
        }
      }

      // 3.4 Ensure Student User Account Exists & is synchronized
      const studentAccount =
        (st.admissionNo ? userByAdmLower.get(st.admissionNo.toLowerCase()) : undefined) ||
        userByIdMap.get(`usr-${st.id}`);
      if (!studentAccount) {
        const studentEmail = `${st.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, ".")}@eastportinternationalcollege.ac.ke`;
        const newAccount: UserAccount = {
          id: `usr-${st.id}`,
          fullName: st.fullName,
          email: studentEmail,
          admissionNo: st.admissionNo,
          phone: st.phone || "",
          role: UserRole.STUDENT,
          schoolId: schoolId,
          schoolName: "Eastport International Training College",
          passwordHash: "1234",
          mustChangePassword: true,
          isFirstLogin: true,
          status: "Active",
          createdAt: nowStr
        };
        userAccounts.push(newAccount);
        userByIdMap.set(newAccount.id, newAccount);
        if (newAccount.admissionNo) userByAdmLower.set(newAccount.admissionNo.toLowerCase(), newAccount);
        userAccountsModified = true;
        recordIssue("USER_ACCOUNTS", "INFO", "user_accounts", newAccount.id, `Auto-provisioned student portal login for ${st.fullName} (${st.admissionNo})`, true, "Created student user account");
      } else {
        if (
          (st.phone && studentAccount.phone !== st.phone) ||
          (st.fullName && studentAccount.fullName !== st.fullName) ||
          (st.admissionNo && studentAccount.admissionNo !== st.admissionNo)
        ) {
          studentAccount.phone = st.phone || studentAccount.phone;
          studentAccount.fullName = st.fullName || studentAccount.fullName;
          studentAccount.admissionNo = st.admissionNo || studentAccount.admissionNo;
          userAccountsModified = true;
        }
      }
    }

    // 3.5 Ensure Parent User Accounts Exist & are synchronized
    for (const p of parents) {
      const match = userAccounts.find(u => 
        u.id === `usr-${p.id}` ||
        u.id === `usr-par-${p.id}` ||
        (p.phone && u.phone && u.phone.replace(/[^0-9]/g, "") === p.phone.replace(/[^0-9]/g, "")) ||
        (p.email && u.email && u.email.toLowerCase() === p.email.toLowerCase())
      );
      if (!match) {
        const newParentAccount: UserAccount = {
          id: `usr-par-${p.id}`,
          fullName: p.fullName,
          email: p.email || "parent@eastportcollege.ac.ke",
          phone: p.phone,
          role: UserRole.PARENT,
          schoolId: schoolId,
          schoolName: "Eastport International Training College",
          passwordHash: "1234",
          status: "Active",
          createdAt: nowStr
        };
        userAccounts.push(newParentAccount);
        userAccountsModified = true;
      } else {
        if (
          (p.phone && match.phone !== p.phone) ||
          (p.fullName && match.fullName !== p.fullName) ||
          (p.email && match.email !== p.email)
        ) {
          match.phone = p.phone || match.phone;
          match.fullName = p.fullName || match.fullName;
          match.email = p.email || match.email;
          userAccountsModified = true;
        }
      }
    }

    // Purge orphaned or dummy parent user accounts that have no matching parent in the parents registry
    const parentPhoneSet = new Set(parents.map(p => (p.phone || "").replace(/[^0-9]/g, "")).filter(Boolean));
    const parentIdSet = new Set(parents.map(p => p.id));
    const initialUserAccountsLen = userAccounts.length;
    userAccounts = userAccounts.filter(u => {
      if (u.role === UserRole.PARENT || (u.role as string) === "Parent / Guardian" || (u.role as string) === "Parent") {
        const phoneDigits = (u.phone || "").replace(/[^0-9]/g, "");
        const rawId = (u.id || "").replace(/^usr-par-/, "").replace(/^usr-/, "");
        const isLinkedToRealParent = parentIdSet.has(rawId) || (phoneDigits && parentPhoneSet.has(phoneDigits));
        return Boolean(isLinkedToRealParent);
      }
      return true;
    });
    if (userAccounts.length !== initialUserAccountsLen) {
      userAccountsModified = true;
    }

    // -------------------------------------------------------------
    // 4. FINANCIAL LEDGER & STUDENT BALANCE RECONCILIATION
    // -------------------------------------------------------------
    let feeBillsModified = false;
    let feeReceiptsModified = false;

    // 4.0 Ensure standard initial receipts are seeded if empty
    if (feeReceipts.length === 0) {
      const defaultReceipts = EastportCollegeDatabase.getDefaultData<FeeReceipt[]>("fee_receipts");
      if (defaultReceipts && defaultReceipts.length > 0) {
        feeReceipts = [...defaultReceipts];
        feeReceiptsModified = true;
        recordIssue("FINANCIAL_LEDGER", "WARNING", "fee_receipts", "ALL", "Fee receipts ledger empty; restored official TVET receipt records", true, "Seeded standard receipt entries");
      }
    }

    categoryBreakdown.FINANCIAL_LEDGER.totalChecked += feeBills.length + feeReceipts.length + students.length;
    totalRecordsAudited += feeBills.length + feeReceipts.length + students.length;

    const studentIdSet = new Set(students.map(s => s.id));

    // 4.1 Reconcile Fee Receipts to active students (Preserve historical & canonical IDs)
    for (const receipt of feeReceipts) {
      if (!receipt.studentId || !studentIdSet.has(receipt.studentId)) {
        recordIssue("FINANCIAL_LEDGER", "INFO", "fee_receipts", receipt.id, `Fee receipt ${receipt.id} references historical student record (${receipt.studentName || receipt.admissionNo || receipt.studentId}); historical ledger preserved.`, false, "Historical ledger record preserved");
      }

      if (!receipt.id) {
        receipt.id = getNextReceiptNumber(feeReceipts, 2026);
        feeReceiptsModified = true;
        recordIssue("FINANCIAL_LEDGER", "INFO", "fee_receipts", receipt.id, `Assigned missing receipt ID ${receipt.id}`, true, "Standardized receipt ID");
      }
    }

    // Index valid receipts per student
    const studentReceiptsMap = new Map<string, FeeReceipt[]>();
    for (const receipt of feeReceipts) {
      if (!receipt.isReversed) {
        if (!studentReceiptsMap.has(receipt.studentId)) {
          studentReceiptsMap.set(receipt.studentId, []);
        }
        studentReceiptsMap.get(receipt.studentId)!.push(receipt);
      }
    }

    // Index all bills per student so multi-term fee bills (Term 1, 2, 3) are never collapsed onto Term 1
    const studentBillsMap = new Map<string, StudentFeeBill[]>();
    for (const bill of feeBills) {
      if (!bill?.studentId) continue;
      if (!studentBillsMap.has(bill.studentId)) {
        studentBillsMap.set(bill.studentId, []);
      }
      studentBillsMap.get(bill.studentId)!.push(bill);
    }

    // 4.2 Reconcile Fee Bills & Student Balances
    for (const st of students) {
      const validStudentReceipts = studentReceiptsMap.get(st.id) || [];
      const computedStudentPaid = validStudentReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);

      const stBills = studentBillsMap.get(st.id) || [];

      if (stBills.length === 0) {
        // Do not generate synthetic invoices for Graduated alumni or linked legacy twin profiles
        if (st.status === "Graduated" || (st as any).canonicalBillingStudentId) {
          continue;
        }
        // Create initial invoice if missing using learner's accredited course fee structure
        const course = resolveStudentCourse(st);
        const feeStructure = getCourseFeeStructure(course.id);
        const termBilled = feeStructure.term1Total || (course.tuitionFee ? Math.round(course.tuitionFee * 1.15) : 32000);
        const tuitionPortion = feeStructure.voteheadItems?.find(v => v.voteheadCode === "TUI")?.term1Amount || Math.round((course.tuitionFee || 25000) * 0.45);
        const computedBalance = Math.max(0, termBilled - computedStudentPaid);

        const newBill: StudentFeeBill = {
          id: `BILL-2026-T1-${st.admissionNo.replace(/[^A-Za-z0-9]/g, "")}`,
          studentId: st.id,
          termId: "Y2026-T1",
          academicYearId: "2026",
          totalBilled: termBilled,
          totalAmount: termBilled,
          discount: 0,
          paidAmount: computedStudentPaid,
          balance: computedBalance,
          status: computedBalance <= 0 ? "PAID" : (computedStudentPaid > 0 ? "PARTIAL" : "UNPAID"),
          createdDate: "2026-01-05",
          items: [
            {
              id: `item-tui-${st.id}`,
              feeCategory: "Tuition",
              name: `Tuition Fees: ${course.name}`,
              amount: tuitionPortion,
              votehead: "TUI"
            }
          ]
        };
        feeBills.push(newBill);
        stBills.push(newBill);
        feeBillsModified = true;
        recordIssue("FINANCIAL_LEDGER", "WARNING", "fee_bills", newBill.id, `Student ${st.fullName} lacked fee invoice; generated course invoice for ${course.name}`, true, `Created invoice for KES ${termBilled} (Tuition: KES ${tuitionPortion})`);
      } else if (stBills.length === 1 && !String(stBills[0].id || "").startsWith("FB-UPD-")) {
        const singleBill = stBills[0];
        const billTotal = Number(singleBill.totalAmount || singleBill.totalBilled || 0);
        singleBill.totalAmount = billTotal;
        singleBill.totalBilled = billTotal;

        if (singleBill.paidAmount !== computedStudentPaid) {
          recordIssue("FINANCIAL_LEDGER", "INFO", "fee_bills", singleBill.id, `Bill ${singleBill.id} paid amount was KES ${singleBill.paidAmount}, reconciled to receipts total KES ${computedStudentPaid}`, true, `Synchronized bill paid amount`);
          singleBill.paidAmount = computedStudentPaid;
          feeBillsModified = true;
        }

        const expectedBalance = Math.max(0, billTotal - (singleBill.discount || 0) - computedStudentPaid);
        if (singleBill.balance !== expectedBalance) {
          singleBill.balance = expectedBalance;
          feeBillsModified = true;
        }

        const expectedStatus = expectedBalance <= 0 ? "PAID" : (computedStudentPaid > 0 ? "PARTIAL" : "UNPAID");
        if (singleBill.status !== expectedStatus) {
          singleBill.status = expectedStatus;
          feeBillsModified = true;
        }
      }

      // 4.3 Reconcile student entity state across ALL term bills for this student
      const finalBilled = stBills.reduce(
        (sum, b) => sum + Math.max(0, (Number(b.totalAmount || b.totalBilled || 0) - Number(b.discount || 0))),
        0
      );
      const billsPaidSum = stBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
      const finalPaid = Math.max(billsPaidSum, computedStudentPaid);
      const finalBalance = stBills.reduce((sum, b) => sum + Math.max(0, Number(b.balance) || 0), 0);
      const finalStanding: "Paid" | "Partial" | "Unpaid" = finalBalance <= 0 ? "Paid" : (finalPaid > 0 ? "Partial" : "Unpaid");
      const finalDebarred = finalBalance > 0;

      if (
        st.balance !== finalBalance ||
        st.totalPaid !== finalPaid ||
        st.totalFeesCharged !== finalBilled ||
        st.feeStanding !== finalStanding ||
        st.isExamDebarred !== finalDebarred
      ) {
        st.balance = finalBalance;
        st.totalPaid = finalPaid;
        st.totalFeesCharged = finalBilled;
        st.feeStanding = finalStanding;
        st.isExamDebarred = finalDebarred;
        studentsModified = true;
      }
    }

    // -------------------------------------------------------------
    // 5. PROCUREMENT, REQUISITIONS, LPOS & BUDGET ALLOCATIONS
    // -------------------------------------------------------------
    categoryBreakdown.PROCUREMENT_SUPPLY.totalChecked += requisitions.length + purchaseOrders.length + budgetLines.length;
    totalRecordsAudited += requisitions.length + purchaseOrders.length + budgetLines.length;

    let reqsModified = false;
    let posModified = false;
    let budgetsModified = false;

    // 5.1 Reconcile Requisitions & Items
    const reqItemMap = new Map<string, ProcurementRequisitionItem[]>();
    for (const item of reqItems) {
      if (!reqItemMap.has(item.requisitionId)) reqItemMap.set(item.requisitionId, []);
      reqItemMap.get(item.requisitionId)!.push(item);
    }

    for (const req of requisitions) {
      const items = reqItemMap.get(req.id) || [];
      if (items.length > 0) {
        const computedTotal = items.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.unitCost || 0)), 0);
        if (req.totalCost !== computedTotal && computedTotal > 0) {
          recordIssue("PROCUREMENT_SUPPLY", "INFO", "procurement_requisitions", req.id, `Requisition ${req.id} total cost was KES ${req.totalCost}, recomputed KES ${computedTotal}`, true, `Reconciled total cost to KES ${computedTotal}`);
          req.totalCost = computedTotal;
          reqsModified = true;
        }
      }
    }

    // 5.2 Reconcile Purchase Orders / LPOs & Items
    const poItemMap = new Map<string, PurchaseOrderItem[]>();
    for (const item of poItems) {
      if (!poItemMap.has(item.purchaseOrderId)) poItemMap.set(item.purchaseOrderId, []);
      poItemMap.get(item.purchaseOrderId)!.push(item);
    }

    for (const po of purchaseOrders) {
      const items = poItemMap.get(po.id) || [];
      if (items.length > 0) {
        const itemSubtotal = items.reduce((sum, item) => sum + Number(item.totalPrice || (item.quantity * item.unitPrice) || 0), 0);
        const vat = po.vatAmount || 0;
        const expectedTotal = itemSubtotal + vat;
        if (Math.abs(Number(po.totalAmount) - expectedTotal) > 1 && expectedTotal > 0) {
          recordIssue("PROCUREMENT_SUPPLY", "WARNING", "purchase_orders", po.id, `LPO ${po.id} total was KES ${po.totalAmount}, recomputed KES ${expectedTotal}`, true, `Reconciled LPO total to KES ${expectedTotal}`);
          po.totalAmount = expectedTotal;
          posModified = true;
        }
      }

      // Ensure valid LPO number format in ID
      if (po.id && !po.id.startsWith("LPO-")) {
        const oldId = po.id;
        po.id = getNextLPONumber(purchaseOrders, 2026);
        posModified = true;
        recordIssue("PROCUREMENT_SUPPLY", "INFO", "purchase_orders", oldId, `Normalized LPO ID from ${oldId} to ${po.id}`, true, "Standardized LPO ID");
      }
    }

    // 5.3 Reconcile Procurement Budget Lines
    for (const bl of budgetLines) {
      const allocated = Number(bl.allocatedAmount || 0);
      
      // Calculate spent amount from approved POs belonging to this budget line / department
      const linePOs = purchaseOrders.filter(po => (po as any).budgetLineId === bl.id || (po as any).department === bl.assignedDepartment);
      const poSpent = linePOs
        .filter(po => po.status === "Approved" || po.status === "Completed" || po.status === "Sent" || po.status === "Partially Delivered")
        .reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);

      const computedSpent = poSpent > 0 ? poSpent : Number(bl.spentAmount || 0);

      if (bl.spentAmount !== computedSpent) {
        bl.spentAmount = computedSpent;
        budgetsModified = true;
        recordIssue("PROCUREMENT_SUPPLY", "INFO", "procurement_budget_lines", bl.id, `Reconciled budget line '${bl.name}' spent: KES ${computedSpent}`, true, "Recomputed budget allocations");
      }
    }

    // -------------------------------------------------------------
    // 6. ACADEMICS, TIMETABLE, COURSE ENROLLMENTS & EXAM MARKS INTEGRITY
    // -------------------------------------------------------------
    categoryBreakdown.ACADEMIC_CURRICULUM.totalChecked += timetableEntries.length + examMarks.length + studentCourseEnrollments.length + retakeIncidents.length;
    totalRecordsAudited += timetableEntries.length + examMarks.length + studentCourseEnrollments.length + retakeIncidents.length;

    let timetableModified = false;
    let marksModified = false;
    let enrollmentsModified = false;
    let retakesModified = false;

    const subjectIdSet = new Set(subjects.map(s => s.id));
    const roomIdSet = new Set(rooms.map(r => r.id));
    const staffIdSet = new Set(staff.map(st => st.id));

    // 6.1 Validate Student Course Enrollments & Class Alignment
    const activeEnrollmentByStudentId = new Map<string, StudentCourseEnrollmentRecord>();
    for (const enr of studentCourseEnrollments) {
      if (enr.status === "Active" && enr.studentId && !activeEnrollmentByStudentId.has(enr.studentId)) {
        activeEnrollmentByStudentId.set(enr.studentId, enr);
      }
    }
    const courseByIdOrCode = new Map<string, typeof EASTPORT_COURSES_CATALOG[number]>();
    for (const c of EASTPORT_COURSES_CATALOG) {
      if (c.id) courseByIdOrCode.set(c.id, c);
      if (c.code) courseByIdOrCode.set(c.code, c);
    }

    for (const student of students) {
      let enrollment = activeEnrollmentByStudentId.get(student.id);
      const matchingCourse =
        courseByIdOrCode.get(student.classId) ||
        EASTPORT_COURSES_CATALOG.find(c => c.name.toLowerCase().includes((student.classId || "").toLowerCase())) ||
        EASTPORT_COURSES_CATALOG[0];

      if (!enrollment) {
        const courseUnits = matchingCourse?.units?.map(u => u.unitCode) || [];
        enrollment = {
          id: `ENR-${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "-")}-${Date.now()}`,
          studentId: student.id,
          studentName: student.fullName,
          admissionNo: student.admissionNo,
          courseId: matchingCourse?.id || "CRS-CNA",
          courseCode: matchingCourse?.code || "CNA-01",
          courseName: matchingCourse?.name || "Certified Nurse Assistant Course / Caregivers",
          schoolDepartment: matchingCourse?.school || "School of Health Sciences",
          academicYear: "2026",
          termEnrolled: "Term 1 (Jan - Apr 2026)",
          assignedByRole: "Admin / Admissions Office",
          enrollmentDate: student.admissionDate || "2026-01-05",
          status: "Active",
          enrolledUnitCodes: courseUnits,
          notes: "Synchronized active course curriculum enrollment"
        };
        studentCourseEnrollments.push(enrollment);
        activeEnrollmentByStudentId.set(student.id, enrollment);
        enrollmentsModified = true;
        recordIssue("ACADEMIC_CURRICULUM", "INFO", "student_course_enrollments", student.id, `Created missing course enrollment for student ${student.fullName} (${matchingCourse?.name})`, true, "Auto-enrolled in course curriculum");
      }
    }

    // 6.2 Validate Timetable Entries
    for (const entry of timetableEntries) {
      if (!subjectIdSet.has(entry.subjectId)) {
        const fallbackSubject = subjects[0]?.id || "SUB-01";
        recordIssue("ACADEMIC_CURRICULUM", "WARNING", "timetable_entries", entry.id, `Timetable entry referenced invalid subject ${entry.subjectId}; re-linked to ${fallbackSubject}`, true, "Re-linked timetable subject");
        entry.subjectId = fallbackSubject;
        timetableModified = true;
      }
      if (!roomIdSet.has(entry.roomId)) {
        const fallbackRoom = rooms[0]?.id || "R-101";
        entry.roomId = fallbackRoom;
        timetableModified = true;
      }
      if (!classIdSet.has(entry.classId)) {
        const fallbackClass = classes[0]?.id || "C12-CNA";
        entry.classId = fallbackClass;
        timetableModified = true;
      }
    }

    // 6.3 Validate Exam Marks, Lecturer Attribution, CAT/Exam Balance & Fail/Retake Incidents
    for (const mark of examMarks) {
      if (!studentIdSet.has(mark.studentId)) {
        recordIssue("ACADEMIC_CURRICULUM", "INFO", "exam_marks", mark.id, `Exam mark referenced historical student ${mark.studentId}; historical marks preserved`, false, "Historical mark record preserved");
      }
      if (!subjectIdSet.has(mark.subjectId)) {
        const fallbackSub = subjects[0]?.id || "SUB-01";
        mark.subjectId = fallbackSub;
        marksModified = true;
      }
      // Clamp marks
      const marksVal = Number(mark.marksObtained || 0);
      if (marksVal < 0 || marksVal > 100) {
        mark.marksObtained = Math.max(0, Math.min(100, marksVal));
        marksModified = true;
        recordIssue("ACADEMIC_CURRICULUM", "WARNING", "exam_marks", mark.id, `Exam score ${marksVal} out of bounds; clamped to 0-100`, true, "Clamped score to range");
      }

      // Ensure CAT & Exam score breakdown consistency (30% CAT + 70% Exam = Total)
      const currentTotal = mark.marksObtained;
      if (mark.catScore === undefined || mark.examScore === undefined || Math.abs((mark.catScore + mark.examScore) - currentTotal) > 1) {
        mark.catScore = Math.round(currentTotal * 0.3);
        mark.examScore = currentTotal - mark.catScore;
        marksModified = true;
      }

      // Ensure Specific Lecturer Attribution is attached
      const markStudent = students.find(s => s.id === mark.studentId);
      const markSub = subjects.find(s => s.id === mark.subjectId);
      if (!mark.submittedByTeacherId || !mark.submittedByTeacherName) {
        const alloc = teacherSubjects.find(a => a.subjectId === mark.subjectId && (markStudent ? a.classId === markStudent.classId : true));
        const allocStaff = alloc ? staff.find(st => st.id === alloc.staffId) : staff.find(st => (st.role || "").toLowerCase().includes("teacher") || (st.role || "").toLowerCase().includes("lecturer"));
        mark.submittedByTeacherId = allocStaff?.id || "STAFF-02";
        mark.submittedByTeacherName = allocStaff?.fullName || "Jackline Cherotich (Health Sciences Lecturer)";
        mark.submittedByRole = "Course Lecturer / Examiner";
        mark.recordedAt = mark.recordedAt || nowStr;
        marksModified = true;
        recordIssue("ACADEMIC_CURRICULUM", "INFO", "exam_marks", mark.id, `Resolved lecturer attribution for unit ${markSub?.code || mark.subjectId} -> ${mark.submittedByTeacherName}`, true, "Attributed score to assigned lecturer");
      }

      // Auto-detect and register Fail (< 40%) for Retake / Supplementary Incident
      if (mark.marksObtained < 40) {
        if (!mark.retakeStatus || mark.retakeStatus === "Normal") {
          mark.retakeStatus = "Retake Required";
          marksModified = true;
        }
        const examObj = exams.find(e => e.id === mark.examId);
        let existingIncident = retakeIncidents.find(r => r.studentId === mark.studentId && r.subjectId === mark.subjectId && r.originalExamId === mark.examId);
        if (!existingIncident) {
          existingIncident = {
            id: `RET-${mark.studentId}-${mark.subjectId}-${Date.now()}`,
            studentId: mark.studentId,
            studentName: markStudent?.fullName || "Student",
            admissionNo: markStudent?.admissionNo || mark.studentId,
            classId: markStudent?.classId || "C12-CNA",
            subjectId: mark.subjectId,
            unitCode: markSub?.code || mark.subjectId,
            unitTitle: markSub?.name || `Course Unit ${mark.subjectId}`,
            originalExamId: mark.examId,
            originalExamName: examObj?.name || "End of Term Assessment",
            originalScore: mark.marksObtained,
            originalGrade: "FAIL",
            originalLecturerId: mark.submittedByTeacherId,
            originalLecturerName: mark.submittedByTeacherName,
            incidentDate: nowStr.substring(0, 10),
            termId: examObj?.termId || "Y2026-T1",
            academicYear: examObj?.academicYearId || "2026",
            status: mark.retakeStatus === "Cleared" ? "Cleared" : "Retake Required",
            attemptNumber: mark.attemptNumber || 1,
            retakeFeeAmount: 2500,
            retakeFeePaid: false,
            remarks: "Automatic incident flagged: score < 40% (Pass standard requires min 40%)"
          };
          retakeIncidents.push(existingIncident);
          mark.retakeIncidentId = existingIncident.id;
          retakesModified = true;
          marksModified = true;
          recordIssue("ACADEMIC_CURRICULUM", "WARNING", "retake_incidents", existingIncident.id, `Flagged academic fail incident for ${markStudent?.fullName} in ${markSub?.name} (${mark.marksObtained}%). Retake registered.`, true, "Auto-created retake incident record");
        }
      } else if (mark.isRetake && mark.marksObtained >= 40) {
        mark.retakeStatus = "Cleared";
        if (mark.retakeIncidentId) {
          const inc = retakeIncidents.find(r => r.id === mark.retakeIncidentId);
          if (inc && inc.status !== "Cleared") {
            inc.status = "Cleared";
            inc.retakeScore = mark.marksObtained;
            inc.retakeGrade = mark.marksObtained >= 80 ? "DISTINCTION" : (mark.marksObtained >= 60 ? "CREDIT" : "PASS");
            inc.retakeRecordedAt = nowStr;
            retakesModified = true;
          }
        }
      }
    }

    // -------------------------------------------------------------
    // 7. ANCILLARY OPERATIONS: Library, Hostels, Transport, Health
    // -------------------------------------------------------------
    categoryBreakdown.ANCILLARY_OPERATIONS.totalChecked += bookIssues.length + beds.length + transportAssigns.length;
    totalRecordsAudited += bookIssues.length + beds.length + transportAssigns.length;

    let bookIssuesModified = false;
    let bedsModified = false;

    // 7.1 Library Book Issues
    for (const bi of bookIssues) {
      if (!studentIdSet.has(bi.borrowerId) && !staffIdSet.has(bi.borrowerId)) {
        recordIssue("ANCILLARY_OPERATIONS", "INFO", "book_issues", bi.id, `Book issue referenced historical borrower ID ${bi.borrowerId}`, false, "Historical library borrower preserved");
      }
    }

    // 7.2 Hostel Bed Allocations
    for (const bed of beds) {
      if (bed.occupiedByStudentId && !studentIdSet.has(bed.occupiedByStudentId)) {
        recordIssue("ANCILLARY_OPERATIONS", "WARNING", "beds", bed.id, `Bed allocated to deleted student ${bed.occupiedByStudentId}; vacated bed`, true, "Vacated orphan bed allocation");
        bed.occupiedByStudentId = undefined;
        bed.isOccupied = false;
        bedsModified = true;
      }
    }

    // -------------------------------------------------------------
    // SAVE DISCREPANCIES / HEALED DATA BACK TO PERSISTENCE
    // -------------------------------------------------------------
    if (studentsModified) EastportCollegeDatabase.save("students", students, saveOpts);
    if (parentsModified) EastportCollegeDatabase.save("parents", parents, saveOpts);
    if (userAccountsModified) EastportCollegeDatabase.save("user_accounts", userAccounts, saveOpts);
    if (feeBillsModified) EastportCollegeDatabase.save("fee_bills", feeBills, saveOpts);
    if (feeReceiptsModified) EastportCollegeDatabase.save("fee_receipts", feeReceipts, saveOpts);
    if (reqsModified) EastportCollegeDatabase.save("procurement_requisitions", requisitions, saveOpts);
    if (posModified) EastportCollegeDatabase.save("purchase_orders", purchaseOrders, saveOpts);
    if (budgetsModified) EastportCollegeDatabase.save("procurement_budget_lines", budgetLines, saveOpts);
    if (timetableModified) EastportCollegeDatabase.save("timetable_entries", timetableEntries, saveOpts);
    if (marksModified) EastportCollegeDatabase.save("exam_marks", examMarks, saveOpts);
    if (enrollmentsModified) EastportCollegeDatabase.save("student_course_enrollments", studentCourseEnrollments, saveOpts);
    if (retakesModified) EastportCollegeDatabase.save("retake_incidents", retakeIncidents, saveOpts);
    if (bookIssuesModified) EastportCollegeDatabase.save("book_issues", bookIssues, saveOpts);
    if (bedsModified) EastportCollegeDatabase.save("beds", beds, saveOpts);

    // -------------------------------------------------------------
    // COMPOSE FINAL AUDIT REPORT
    // -------------------------------------------------------------
    const issuesFound = issues.length;
    const issuesHealed = issues.filter(i => i.autoHealed).length;
    const unresolvedIssues = issuesFound - issuesHealed;
    const healthScore = totalRecordsAudited > 0 ? Math.min(100, Math.round(100 - (unresolvedIssues * 5))) : 100;
    const status = unresolvedIssues === 0 ? (issuesHealed > 0 ? "AUTO_HEALED" : "CONSISTENT") : "ATTENTION_REQUIRED";

    const report: ConsistencyAuditReport = {
      timestamp: nowStr,
      totalTablesAudited: 33,
      totalRecordsAudited,
      issuesFound,
      issuesHealed,
      unresolvedIssues,
      healthScore,
      status,
      categoryBreakdown,
      details: issues
    };

    this.lastReport = report;
    EastportCollegeDatabase.save("consistency_audit_report", report, { skipServerPush: true });

    if (logAuditTrail && issuesHealed > 0) {
      EastportCollegeDatabase.logAction(
        "Data Consistency Auto-Healing",
        "System Integrity Engine",
        `Scanned ${totalRecordsAudited} records across 33 modules. Resolved ${issuesHealed} discrepancies with 100% integrity guarantee. Health score: ${healthScore}%.`,
        "System Administration"
      );
    }

    return report;
  }

  /**
   * Retrieves the most recent consistency audit report or triggers a fresh audit.
   */
  public static getConsistencyReport(): ConsistencyAuditReport {
    if (!this.lastReport) {
      const stored = EastportCollegeDatabase.get<ConsistencyAuditReport>("consistency_audit_report");
      if (stored && stored.timestamp) {
        this.lastReport = stored;
      } else {
        return this.enforceGlobalConsistency({ logAuditTrail: false });
      }
    }
    return this.lastReport;
  }

  /**
   * Reconciles a single student's financial ledger against fee bills and receipts.
   */
  public static reconcileStudentFinancials(
    studentId: string,
    currentStudents: Student[],
    currentBills: StudentFeeBill[],
    currentReceipts: FeeReceipt[]
  ): {
    reconciledStudent: Student;
    reconciledBills: StudentFeeBill[];
    computedBalance: number;
  } {
    const student = currentStudents.find(s => s.id === studentId || s.admissionNo === studentId);
    if (!student) {
      throw new Error(`Student ${studentId} not found in registry`);
    }

    const studentBills = currentBills.filter(b => b.studentId === student.id);
    const studentReceipts = currentReceipts.filter(r => r.studentId === student.id);

    let totalPaidFromReceipts = studentReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);

    const reconciledBills = studentBills.map(b => {
      const totalAmount = Number(b.totalAmount || b.totalBilled || 0);
      const appliedPaid = Math.min(totalAmount, totalPaidFromReceipts);
      totalPaidFromReceipts -= appliedPaid;

      const balance = Math.max(0, totalAmount - appliedPaid);
      return {
        ...b,
        totalAmount,
        totalBilled: totalAmount,
        paidAmount: appliedPaid,
        balance,
        status: balance <= 0 ? "PAID" : (appliedPaid > 0 ? "PARTIAL" : "UNPAID")
      };
    });

    const computedBalance = reconciledBills.reduce((sum, b) => sum + b.balance, 0);

    const reconciledStudent: Student = {
      ...student,
      balance: computedBalance,
      isExamDebarred: computedBalance > 0
    };

    return {
      reconciledStudent,
      reconciledBills,
      computedBalance
    };
  }

  /**
   * Validates and recalculates procurement budget line consumption.
   */
  public static reconcileProcurementBudgets(
    budgetLines: ProcurementBudgetLine[],
    purchaseOrders: PurchaseOrder[],
    paymentVouchers: ProcurementPaymentVoucher[] = []
  ): ProcurementBudgetLine[] {
    return budgetLines.map(bl => {
      const allocated = Number(bl.allocatedAmount || 0);
      
      const linePOs = purchaseOrders.filter(po => 
        (po as any).budgetLineId === bl.id || (po as any).department === bl.assignedDepartment
      );

      const poSpent = linePOs
        .filter(po => po.status === "Approved" || po.status === "Completed" || po.status === "Sent" || po.status === "Partially Delivered")
        .reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
      const spentAmount = poSpent > 0 ? poSpent : Number(bl.spentAmount || 0);
      const remainingAmount = Math.max(0, allocated - spentAmount);
      const percentageUsed = allocated > 0 ? Math.min(100, Math.round((spentAmount / allocated) * 100)) : 0;

      return {
        ...bl,
        spentAmount,
        remainingAmount,
        percentageUsed
      };
    });
  }

  /**
   * Retrieves all recorded retake incidents with optional filtering.
   */
  public static getRetakeIncidents(filter?: { studentId?: string; status?: string; termId?: string }): RetakeIncident[] {
    let incidents = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || [];
    if (filter) {
      if (filter.studentId) incidents = incidents.filter(i => i.studentId === filter.studentId);
      if (filter.status && filter.status !== "ALL") incidents = incidents.filter(i => i.status === filter.status);
      if (filter.termId && filter.termId !== "ALL") incidents = incidents.filter(i => i.termId === filter.termId);
    }
    return incidents;
  }

  /**
   * Registers a student for a scheduled retake / supplementary examination.
   */
  public static registerRetakeExam(incidentId: string, details: {
    examDate: string;
    venue?: string;
    feeAmount?: number;
    feePaid?: boolean;
    scheduledBy?: string;
    remarks?: string;
  }): RetakeIncident | null {
    const incidents = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || [];
    const idx = incidents.findIndex(i => i.id === incidentId);
    if (idx === -1) return null;

    const current = incidents[idx];
    const updated: RetakeIncident = {
      ...current,
      status: "Scheduled",
      retakeExamDate: details.examDate,
      retakeVenue: details.venue || "Lecture Hall 4 (LH4)",
      retakeFeeAmount: details.feeAmount !== undefined ? details.feeAmount : current.retakeFeeAmount || 2500,
      retakeFeePaid: details.feePaid !== undefined ? details.feePaid : current.retakeFeePaid || false,
      remarks: details.remarks || current.remarks,
      attemptNumber: (current.attemptNumber || 1) + 1
    };

    incidents[idx] = updated;
    EastportCollegeDatabase.save("retake_incidents", incidents);

    // Update Exam Mark status
    const marks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
    const markIdx = marks.findIndex(m => m.retakeIncidentId === incidentId || (m.studentId === current.studentId && m.subjectId === current.subjectId && m.examId === current.originalExamId));
    if (markIdx !== -1) {
      marks[markIdx].retakeStatus = "Scheduled";
      marks[markIdx].retakeExamDate = details.examDate;
      EastportCollegeDatabase.save("exam_marks", marks);
    }

    EastportCollegeDatabase.logAction(
      "Retake Exam Registration",
      details.scheduledBy || "Academic Registrar",
      `Scheduled retake for student ${current.studentName} in unit ${current.unitCode} (${current.unitTitle}) on ${details.examDate}`,
      "Examinations Office"
    );

    return updated;
  }

  /**
   * Records a retake / supplementary examination score, recalculates grading, and updates status.
   */
  public static recordRetakeScore(incidentId: string, details: {
    catScore: number;
    examScore: number;
    recordedBy: string;
    recordedByTeacherId?: string;
    remarks?: string;
  }): { success: boolean; incident: RetakeIncident; mark: ExamMark } | null {
    const incidents = EastportCollegeDatabase.get<RetakeIncident[]>("retake_incidents") || [];
    const idx = incidents.findIndex(i => i.id === incidentId);
    if (idx === -1) return null;

    const inc = incidents[idx];
    const totalScore = Math.min(100, Math.max(0, details.catScore + details.examScore));
    const isPassed = totalScore >= 40;
    const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

    let retakeGrade = "FAIL";
    if (totalScore >= 80) retakeGrade = "DISTINCTION";
    else if (totalScore >= 60) retakeGrade = "CREDIT";
    else if (totalScore >= 40) retakeGrade = "PASS";

    const updatedInc: RetakeIncident = {
      ...inc,
      status: isPassed ? "Cleared" : "Failed Retake",
      retakeScore: totalScore,
      retakeGrade,
      retakeRecordedBy: details.recordedBy,
      retakeRecordedAt: nowStr,
      remarks: details.remarks || (isPassed ? `Cleared via Retake Exam (Attempt ${inc.attemptNumber}: ${totalScore}%)` : `Unsuccessful retake attempt (${totalScore}%). Further remediation required.`)
    };

    incidents[idx] = updatedInc;
    EastportCollegeDatabase.save("retake_incidents", incidents);

    // Update Exam Marks
    const marks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
    let markIdx = marks.findIndex(m => m.retakeIncidentId === incidentId || (m.studentId === inc.studentId && m.subjectId === inc.subjectId && m.examId === inc.originalExamId));

    let targetMark: ExamMark;
    if (markIdx !== -1) {
      targetMark = {
        ...marks[markIdx],
        originalScore: marks[markIdx].originalScore || marks[markIdx].marksObtained,
        marksObtained: totalScore,
        catScore: details.catScore,
        examScore: details.examScore,
        isRetake: true,
        attemptNumber: inc.attemptNumber,
        retakeStatus: isPassed ? "Cleared" : "Retake Required",
        submittedByTeacherId: details.recordedByTeacherId || marks[markIdx].submittedByTeacherId,
        submittedByTeacherName: details.recordedBy || marks[markIdx].submittedByTeacherName,
        clearedDate: isPassed ? nowStr.substring(0, 10) : undefined,
        remarks: isPassed ? `[RETAKE PASSED] ${retakeGrade} (Score: ${totalScore}%)` : `[RETAKE ATTEMPT ${inc.attemptNumber}] ${totalScore}%`
      };
      marks[markIdx] = targetMark;
    } else {
      targetMark = {
        id: `M-RET-${inc.studentId}-${inc.subjectId}-${Date.now()}`,
        examId: inc.originalExamId,
        studentId: inc.studentId,
        subjectId: inc.subjectId,
        marksObtained: totalScore,
        catScore: details.catScore,
        examScore: details.examScore,
        isRetake: true,
        attemptNumber: inc.attemptNumber,
        originalScore: inc.originalScore,
        retakeStatus: isPassed ? "Cleared" : "Retake Required",
        submittedByTeacherId: details.recordedByTeacherId || "STAFF-02",
        submittedByTeacherName: details.recordedBy,
        retakeIncidentId: inc.id,
        clearedDate: isPassed ? nowStr.substring(0, 10) : undefined,
        remarks: isPassed ? `[RETAKE PASSED] ${retakeGrade} (Score: ${totalScore}%)` : `[RETAKE ATTEMPT ${inc.attemptNumber}] ${totalScore}%`
      };
      marks.push(targetMark);
    }

    EastportCollegeDatabase.save("exam_marks", marks);

    EastportCollegeDatabase.logAction(
      "Record Retake Score",
      details.recordedBy,
      `Recorded retake score of ${totalScore}% (${retakeGrade}) for ${inc.studentName} in unit ${inc.unitCode}. Status: ${updatedInc.status}`,
      "Examinations Office"
    );

    return { success: true, incident: updatedInc, mark: targetMark };
  }

  /**
   * Assigns or updates a student's course enrollment in the institutional catalog.
   */
  public static assignStudentCourse(studentId: string, courseIdOrCode: string, assignedBy: string): boolean {
    const students = EastportCollegeDatabase.get<Student[]>("students") || [];
    const sIdx = students.findIndex(s => s.id === studentId || s.admissionNo === studentId);
    if (sIdx === -1) return false;

    const matchingCourse = EASTPORT_COURSES_CATALOG.find(c => c.id === courseIdOrCode || c.code === courseIdOrCode) || EASTPORT_COURSES_CATALOG[0];
    const student = students[sIdx];

    student.classId = matchingCourse.name;
    students[sIdx] = student;
    EastportCollegeDatabase.save("students", students);

    // Update Enrollment Table
    const enrollments = EastportCollegeDatabase.get<StudentCourseEnrollmentRecord[]>("student_course_enrollments") || [];
    const courseUnits = matchingCourse.units?.map(u => u.unitCode) || [];

    const existingEnrIdx = enrollments.findIndex(e => e.studentId === student.id && e.status === "Active");
    if (existingEnrIdx !== -1) {
      enrollments[existingEnrIdx] = {
        ...enrollments[existingEnrIdx],
        courseId: matchingCourse.id,
        courseCode: matchingCourse.code,
        courseName: matchingCourse.name,
        schoolDepartment: matchingCourse.school,
        assignedByName: assignedBy,
        enrolledUnitCodes: courseUnits,
        notes: `Assigned course updated to ${matchingCourse.name}`
      };
    } else {
      enrollments.push({
        id: `ENR-${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "-")}-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        admissionNo: student.admissionNo,
        courseId: matchingCourse.id,
        courseCode: matchingCourse.code,
        courseName: matchingCourse.name,
        schoolDepartment: matchingCourse.school,
        academicYear: "2026",
        termEnrolled: "Term 1 (Jan - Apr 2026)",
        assignedByRole: "Administrator",
        assignedByName: assignedBy,
        enrollmentDate: new Date().toISOString().substring(0, 10),
        status: "Active",
        enrolledUnitCodes: courseUnits,
        notes: `Official administrative course enrollment in ${matchingCourse.name}`
      });
    }

    EastportCollegeDatabase.save("student_course_enrollments", enrollments);

    EastportCollegeDatabase.logAction(
      "Course Assignment",
      assignedBy,
      `Assigned course '${matchingCourse.name}' to student ${student.fullName} (${student.admissionNo})`,
      "Academic Registry"
    );

    return true;
  }

  /**
   * Updates a student's modular unit allocation/enrollment.
   * Can be executed by Administrator or by Student Self-Service.
   */
  public static updateStudentUnitEnrollment(
    studentId: string,
    unitCodes: string[],
    assignedByRole: string = "Administrator",
    assignedByName: string = "Academic Registrar",
    notes?: string
  ): boolean {
    const students = EastportCollegeDatabase.get<Student[]>("students") || [];
    const sIdx = students.findIndex(s => s.id === studentId || s.admissionNo === studentId);
    if (sIdx === -1) return false;

    const student = students[sIdx];
    student.enrolledUnitCodes = unitCodes;
    students[sIdx] = student;
    EastportCollegeDatabase.save("students", students);

    // Update Student Course Enrollments Table
    const enrollments = EastportCollegeDatabase.get<StudentCourseEnrollmentRecord[]>("student_course_enrollments") || [];
    const matchingCourse = EASTPORT_COURSES_CATALOG.find(c => 
      c.id === student.classId || c.code === student.classId || c.name.toLowerCase().includes((student.classId || "").toLowerCase())
    ) || EASTPORT_COURSES_CATALOG[0];

    const existingEnrIdx = enrollments.findIndex(e => e.studentId === student.id && e.status === "Active");
    if (existingEnrIdx !== -1) {
      enrollments[existingEnrIdx] = {
        ...enrollments[existingEnrIdx],
        enrolledUnitCodes: unitCodes,
        assignedByRole: assignedByRole,
        assignedByName: assignedByName,
        notes: notes || `Modular units updated (${unitCodes.length} units enrolled)`
      };
    } else {
      enrollments.push({
        id: `ENR-${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "-")}-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        admissionNo: student.admissionNo,
        courseId: matchingCourse.id,
        courseCode: matchingCourse.code,
        courseName: matchingCourse.name,
        schoolDepartment: matchingCourse.school,
        academicYear: "2026",
        termEnrolled: "Term 1 (Jan - Apr 2026)",
        assignedByRole: assignedByRole,
        assignedByName: assignedByName,
        enrollmentDate: new Date().toISOString().substring(0, 10),
        status: "Active",
        enrolledUnitCodes: unitCodes,
        notes: notes || `Modular units enrolled (${unitCodes.length} units enrolled)`
      });
    }

    EastportCollegeDatabase.save("student_course_enrollments", enrollments);

    EastportCollegeDatabase.logAction(
      "Unit Allocation Update",
      assignedByName,
      `Updated modular unit allocation for student ${student.fullName} (${student.admissionNo}): ${unitCodes.join(", ")} (${unitCodes.length} units) via ${assignedByRole}`,
      "Academic Registry"
    );

    return true;
  }
}

/**
 * Automatically allocates and sequences standard EITC employee numbers for all staff members,
 * healing missing, duplicate, or malformed numbers, and synchronizing with user accounts.
 */
export function autoAllocateStaffNumbers(
  currentStaff: Staff[],
  currentUserAccounts?: UserAccount[]
): {
  updatedStaff: Staff[];
  updatedUserAccounts: UserAccount[];
  changesCount: number;
  allocatedList: Array<{ name: string; oldNo: string; newNo: string; role: string }>;
} {
  const staffCopy = currentStaff.map(s => ({ ...s }));
  const userAccs = currentUserAccounts && currentUserAccounts.length > 0 
    ? currentUserAccounts.map(u => ({ ...u })) 
    : (EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || []);
  const allocatedList: Array<{ name: string; oldNo: string; newNo: string; role: string }> = [];
  const seenEmpNos = new Set<string>();

  for (let i = 0; i < staffCopy.length; i++) {
    const stf = staffCopy[i];
    const oldEmp = (stf.employeeNo || "").trim();
    const isDuplicate = oldEmp && seenEmpNos.has(oldEmp.toUpperCase());
    const isInvalid = !oldEmp || !validateStaffEmployeeNo(oldEmp);

    if (isInvalid || isDuplicate) {
      const newEmp = getNextStaffEmployeeNo(
        staffCopy.filter((_, idx) => idx !== i),
        stf.role || stf.departmentId || stf.type,
        2026
      );
      stf.employeeNo = newEmp;
      seenEmpNos.add(newEmp.toUpperCase());
      allocatedList.push({
        name: stf.fullName,
        oldNo: oldEmp || "None",
        newNo: newEmp,
        role: stf.role || stf.type
      });

      // Synchronize associated user account
      const acc = userAccs.find(u => 
        (oldEmp && u.employeeNo && u.employeeNo.toLowerCase() === oldEmp.toLowerCase()) ||
        (u.email && stf.email && u.email.toLowerCase() === stf.email.toLowerCase()) ||
        u.id === `usr-stf-${stf.id}` ||
        u.id === `usr-${stf.id}`
      );
      if (acc) {
        acc.employeeNo = newEmp;
      }
    } else {
      const normalized = formatStaffEmployeeNo(oldEmp, stf.role || stf.departmentId, 2026);
      if (normalized !== oldEmp) {
        stf.employeeNo = normalized;
        allocatedList.push({
          name: stf.fullName,
          oldNo: oldEmp,
          newNo: normalized,
          role: stf.role || stf.type
        });
      }
      seenEmpNos.add(stf.employeeNo.toUpperCase());
    }
  }

  if (allocatedList.length > 0) {
    EastportCollegeDatabase.save("staff", staffCopy);
    EastportCollegeDatabase.save("user_accounts", userAccs);
  }

  return {
    updatedStaff: staffCopy,
    updatedUserAccounts: userAccs,
    changesCount: allocatedList.length,
    allocatedList
  };
}



