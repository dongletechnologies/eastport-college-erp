import { FeeReceipt, Student, StudentFeeBill } from "../types";
import {
  FIXED_ADMISSION_NUMBERS,
  GRADUATION_2026_FEE_TXNS,
  LEGACY_TWIN_TO_CANONICAL,
  UPDATED_LEDGER_ENROLLMENTS,
  UPDATED_LEDGER_VERSION,
  UPDATED_STUDENT_ADDITIONS,
  UpdatedLedgerEnrollment,
  UpdatedLedgerTerm,
  UpdatedStudentAddition,
} from "../data/updatedFeesLedgerData";

export interface ReconcileUpdatedFeesInput {
  students: Student[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  currentVersion?: string | null;
  force?: boolean;
}

export interface ReconcileUpdatedFeesStats {
  version: string;
  changed: boolean;
  addedStudentsCount: number;
  retiredOrphanAndDupBillsCount: number;
  rebuiltCanonicalBillsCount: number;
  preservedLiveReceiptsCount: number;
  preservedExamReceiptsCount: number;
  generatedCanonicalReceiptsCount: number;
  generatedGraduationReceiptsCount: number;
  totalBilledSum: number;
  totalPaidSum: number;
  totalBalanceSum: number;
}

export interface ReconcileUpdatedFeesResult {
  version: string;
  students: Student[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  retiredBillIds: string[];
  retiredReceiptIds: string[];
  stats: ReconcileUpdatedFeesStats;
}

const BURSAR_RECEIVER = "Sharon Bowen (College Bursar)";

function normName(n?: string | null): string {
  return String(n || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normAdm(a?: string | null): string {
  return String(a || "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/\/+/g, "/")
    .replace(/^EICT\//, "EITC/")
    .replace(/^ETIC\//, "EITC/");
}

function nameTokens(n?: string | null): string[] {
  return normName(n).split(" ").filter((t) => t.length >= 2);
}

function isSamePerson(a?: string | null, b?: string | null): boolean {
  const na = normName(a);
  const nb = normName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  let shared = 0;
  for (const w of ta) {
    if (tb.some((x) => x === w || (w.length >= 4 && x.length >= 4 && w.slice(0, 4) === x.slice(0, 4)))) {
      shared++;
    }
  }
  return shared >= Math.min(2, ta.length, tb.length);
}

function inferCourseMeta(courseName: string, admNo: string) {
  const c = courseName.toLowerCase();
  const a = admNo.toUpperCase();
  if (c.includes("caregiv") || c.includes("cna") || a.includes("/CG/")) {
    return {
      courseCode: "HLTH-C-CNA",
      department: "Health Sciences",
      schoolDepartment: "Health Sciences & Caregiving",
      classId: "CLS-CNA",
      className: "Certified Nurse Assistant (CNA)",
    };
  }
  if (c.includes("perioperative") || a.includes("PTT")) {
    const isDip = c.includes("diploma") || a.includes("DPTT");
    return {
      courseCode: isDip ? "HLTH-D-PTT" : "HLTH-C-PTT",
      department: "Health Sciences",
      schoolDepartment: "Health Sciences & Caregiving",
      classId: isDip ? "CLS-DPTT" : "CLS-CPTT",
      className: courseName,
    };
  }
  if (c.includes("health services") || a.includes("HSS")) {
    return {
      courseCode: c.includes("diploma") ? "HLTH-D-HSS" : "HLTH-C-HSS",
      department: "Health Sciences",
      schoolDepartment: "Health Sciences & Caregiving",
      classId: "CLS-HSS",
      className: courseName,
    };
  }
  if (c.includes("community") || a.includes("CHD")) {
    return {
      courseCode: "HLTH-C-CHD",
      department: "Health Sciences",
      schoolDepartment: "Health Sciences & Caregiving",
      classId: "CLS-CHD",
      className: courseName,
    };
  }
  if (c.includes("accountancy") || c.includes("cpa") || c.includes("cams") || a.includes("CPA") || a.includes("CAMS")) {
    return {
      courseCode: c.includes("cams") ? "PROF-CAMS" : "PROF-CPA",
      department: "Professional Studies",
      schoolDepartment: "School of Professional Studies (KASNEB)",
      classId: c.includes("cams") ? "CLS-CAMS" : "CLS-CPA",
      className: courseName,
    };
  }
  if (c.includes("electrical") || a.includes("CEI") || a.includes("CEE") || a.includes("AEI")) {
    return {
      courseCode: "ENG-C-ELEC",
      department: "Engineering & Technical",
      schoolDepartment: "School of Engineering & Technology",
      classId: "CLS-ELEC",
      className: courseName,
    };
  }
  if (c.includes("german") || c.includes("ielts")) {
    return {
      courseCode: c.includes("german") ? "LANG-GER" : "LANG-IELTS",
      department: "Languages",
      schoolDepartment: "School of Languages",
      classId: c.includes("german") ? "CLS-GER" : "CLS-IELTS",
      className: courseName,
    };
  }
  if (c.includes("software") || c.includes("ict") || c.includes("packages") || a.includes("SWD")) {
    return {
      courseCode: c.includes("packages") ? "ICT-PC" : "ICT-CERT",
      department: "ICT & Computing",
      schoolDepartment: "School of Information Communication Technology (ICT)",
      classId: c.includes("packages") ? "CLS-PC" : "CLS-ICT",
      className: courseName,
    };
  }
  return {
    courseCode: "BUS-CERT",
    department: "Business Studies",
    schoolDepartment: "School of Business Studies",
    classId: "CLS-BUS",
    className: courseName,
  };
}

function buildAddedStudent(add: UpdatedStudentAddition): Student {
  const meta = inferCourseMeta(add.courseName, add.admissionNo);
  const slug = add.admissionNo.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || add.id.toLowerCase();
  return {
    id: add.id,
    fullName: add.fullName,
    admissionNo: add.admissionNo,
    gender: "Female",
    email: `${slug}@eastportcollege.ac.ke`,
    phone: "0700000000",
    courseCode: meta.courseCode,
    courseName: add.courseName,
    department: meta.department,
    schoolDepartment: meta.schoolDepartment,
    classId: meta.classId,
    className: meta.className,
    intake: add.intake,
    status: "Active",
    academicYear: add.academicYear || "2026",
    admissionDate: add.academicYear === "2027" ? "2026-11-17" : "2026-05-05",
    totalBilled: 0,
    totalFeesCharged: 0,
    totalPaid: 0,
    balance: 0,
    feeBalance: 0,
    feeStanding: "Unpaid",
    isExamDebarred: false,
  } as unknown as Student;
}

function isLegacyExcelBatchReceipt(r: FeeReceipt): boolean {
  const ref = String(r.referenceNo || "").toUpperCase();
  return (
    ref.startsWith("EXCEL-REF-") ||
    ref.startsWith("OFFLINE-BOOK-") ||
    ref.startsWith("SC-RECEIPT-")
  );
}

function isExamFeeReceipt(r: FeeReceipt): boolean {
  const reason = String(r.paymentReason || "").toLowerCase();
  const ref = String(r.referenceNo || "").toUpperCase();
  return (
    reason.includes("examination") ||
    ref.startsWith("EXCEL-REF-CDAC-") ||
    ref.startsWith("EXCEL-REF-JULY-") ||
    ref.startsWith("EXCEL-REF-NOV") ||
    ref.startsWith("EXCEL-REF-MARC-")
  );
}

function isReconcilerGeneratedReceipt(r: FeeReceipt): boolean {
  const id = String(r.id || "");
  return (
    id.startsWith("UPD-RCP-") ||
    id.startsWith("GRAD-RCP-2026-") ||
    id.startsWith("EXAM-RCP-")
  );
}

function makeBillItems(term: UpdatedLedgerTerm, enrollment: UpdatedLedgerEnrollment, billId: string) {
  const items: any[] = [];
  if (term.admFee && term.admFee > 0) {
    items.push({
      id: `item-adm-${billId}`,
      feeCategory: "Admission",
      name: "Admission & Registration Fee",
      amount: term.admFee,
      votehead: "ADM",
    });
  }
  const remTuition = Math.max(0, term.billed - (term.admFee || 0));
  if (remTuition > 0 || items.length === 0) {
    items.push({
      id: `item-tui-${billId}`,
      feeCategory: enrollment.group === "PC" ? "Short Course" : "Tuition",
      name: `${term.termName} - ${enrollment.courseName}`,
      amount: remTuition,
      votehead: "TUI",
    });
  }
  return items;
}

function computeStatus(billedAfterDiscount: number, paid: number): "PAID" | "PARTIAL" | "UNPAID" {
  const bal = Math.max(0, billedAfterDiscount - paid);
  if (billedAfterDiscount <= 0 && paid <= 0) return "PAID";
  if (bal <= 0) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
}

function needsReconciliation(input: ReconcileUpdatedFeesInput): boolean {
  if (input.force) return true;
  if (input.currentVersion !== UPDATED_LEDGER_VERSION) return true;

  const studentIdSet = new Set((input.students || []).map((s) => s.id));
  const bills = input.feeBills || [];
  for (const b of bills) {
    if (!b || !b.id) continue;
    if (String(b.id).startsWith("BILL-S-") && !studentIdSet.has(b.studentId)) return true;
    if (String(b.id).startsWith("BILL-S-") && (Number(b.totalBilled) || 0) > 100000) return true;
  }

  const receipts = input.feeReceipts || [];
  const receiptRefs = new Set(receipts.map((r) => String(r.referenceNo || "").toUpperCase()));
  for (const g of GRADUATION_2026_FEE_TXNS) {
    if (g.referenceNo && !receiptRefs.has(g.referenceNo.toUpperCase())) return true;
  }
  for (const r of receipts) {
    if (isLegacyExcelBatchReceipt(r) && !isExamFeeReceipt(r)) return true;
  }
  return false;
}

export function reconcileUpdatedFeesLedger(input: ReconcileUpdatedFeesInput): ReconcileUpdatedFeesResult {
  const initialStudents = Array.isArray(input.students) ? input.students : [];
  const initialBills = Array.isArray(input.feeBills) ? input.feeBills : [];
  const initialReceipts = Array.isArray(input.feeReceipts) ? input.feeReceipts : [];

  if (!needsReconciliation(input)) {
    const tb = initialBills.reduce((s, b) => s + (Number(b.totalBilled) || 0), 0);
    const tp = initialBills.reduce((s, b) => s + (Number(b.paidAmount) || 0), 0);
    const tbal = initialBills.reduce((s, b) => s + (Number(b.balance) || 0), 0);
    return {
      version: UPDATED_LEDGER_VERSION,
      students: initialStudents,
      feeBills: initialBills,
      feeReceipts: initialReceipts,
      retiredBillIds: [],
      retiredReceiptIds: [],
      stats: {
        version: UPDATED_LEDGER_VERSION,
        changed: false,
        addedStudentsCount: 0,
        retiredOrphanAndDupBillsCount: 0,
        rebuiltCanonicalBillsCount: 0,
        preservedLiveReceiptsCount: 0,
        preservedExamReceiptsCount: 0,
        generatedCanonicalReceiptsCount: 0,
        generatedGraduationReceiptsCount: 0,
        totalBilledSum: tb,
        totalPaidSum: tp,
        totalBalanceSum: tbal,
      },
    };
  }

  // 1. Clone students and add any genuinely missing Excel students
  const studentsMap = new Map<string, Student>();
  for (const st of initialStudents) {
    if (st?.id) studentsMap.set(st.id, { ...st });
  }

  let addedStudentsCount = 0;
  for (const add of UPDATED_STUDENT_ADDITIONS) {
    if (!studentsMap.has(add.id)) {
      studentsMap.set(add.id, buildAddedStudent(add));
      addedStudentsCount++;
    }
  }

  // Repair colliding, incomplete, or malformed admission numbers cleanly
  for (const [sid, fixedAdm] of Object.entries(FIXED_ADMISSION_NUMBERS)) {
    const existing = studentsMap.get(sid);
    if (existing && fixedAdm) {
      existing.admissionNo = fixedAdm;
    }
  }

  const allStudentsList = Array.from(studentsMap.values());

  // Helper to resolve legacy S-* / payerName / admissionNo to canonical studentId
  const enrollmentBySid = new Map<string, UpdatedLedgerEnrollment[]>();
  for (const enr of UPDATED_LEDGER_ENROLLMENTS) {
    const list = enrollmentBySid.get(enr.studentId) || [];
    list.push(enr);
    enrollmentBySid.set(enr.studentId, list);
  }
  const canonicalLedgerSids = new Set(UPDATED_LEDGER_ENROLLMENTS.map((e) => e.studentId));
  const canonEntriesForLookup = UPDATED_LEDGER_ENROLLMENTS.map((e) => ({
    sid: e.studentId,
    name: e.studentName,
    adm: normAdm(e.admissionNo),
    group: e.group,
  }));

  function resolveCanonicalStudentId(rawSid?: string | null, payerName?: string | null, admHint?: string | null): string {
    const sid = String(rawSid || "").trim();
    if (sid && LEGACY_TWIN_TO_CANONICAL[sid]) return LEGACY_TWIN_TO_CANONICAL[sid];
    if (sid && canonicalLedgerSids.has(sid)) return sid;
    const na = normAdm(admHint);
    if (na) {
      const byAdm = canonEntriesForLookup.find((c) => c.adm === na && (!payerName || isSamePerson(payerName, c.name)));
      if (byAdm) return byAdm.sid;
    }
    if (payerName) {
      const pn = normName(payerName);
      if (pn.includes("kennedy shakei") || pn.includes("kenedy shekei")) {
        if (studentsMap.has("S-0626")) return "S-0626";
      }
      if (pn.includes("june wamboi koige") || pn.includes("june wambui koige")) {
        if (studentsMap.has("S-0141")) return "S-0141";
      }
      const preferMain = canonEntriesForLookup.find((c) => c.group !== "PC" && isSamePerson(payerName, c.name));
      if (preferMain) return preferMain.sid;
      const anyMatch = canonEntriesForLookup.find((c) => isSamePerson(payerName, c.name));
      if (anyMatch) return anyMatch.sid;
      const stMatch = allStudentsList.find((st) => st.id.startsWith("STU-") && isSamePerson(payerName, st.fullName))
        || allStudentsList.find((st) => isSamePerson(payerName, st.fullName));
      if (stMatch) return LEGACY_TWIN_TO_CANONICAL[stMatch.id] || stMatch.id;
    }
    if (sid && studentsMap.has(sid)) return sid;
    if (/^S-\d{3}$/.test(sid)) {
      const padded = `S-0${sid.slice(2)}`;
      if (studentsMap.has(padded)) return LEGACY_TWIN_TO_CANONICAL[padded] || padded;
    }
    return sid;
  }

  // 2. Partition existing receipts: preserve live post-Excel receipts & re-linked historical Exam receipts
  const gradRefSet = new Set(
    GRADUATION_2026_FEE_TXNS.map((g) => g.referenceNo.toUpperCase()).filter(Boolean)
  );
  const preservedLiveReceipts: FeeReceipt[] = [];
  const preservedExamReceipts: FeeReceipt[] = [];
  const retiredReceiptIds: string[] = [];
  const seenExamKeys = new Set<string>();
  const seenLiveRefKeys = new Set<string>();
  const liveExtraPaidBySid = new Map<string, number>();

  for (const r of initialReceipts) {
    if (!r || !r.id) continue;
    const refUpper = String(r.referenceNo || "").toUpperCase();

    if (isReconcilerGeneratedReceipt(r)) {
      // Regenerate cleanly from canonical data on re-runs
      retiredReceiptIds.push(r.id);
      continue;
    }

    if (isLegacyExcelBatchReceipt(r)) {
      if (isExamFeeReceipt(r) && !r.isReversed) {
        const canonSid = resolveCanonicalStudentId(r.studentId, r.payerName);
        const examYear = String(r.date || "2026").slice(0, 4) === "2025" ? "2025" : "2026";
        const examBillId = `FB-EXAM-${canonSid}-${examYear}`;
        const dedupKey = `${canonSid}|${refUpper}|${Number(r.amountPaid) || 0}`;
        if (!seenExamKeys.has(dedupKey)) {
          seenExamKeys.add(dedupKey);
          preservedExamReceipts.push({
            ...r,
            studentId: canonSid || r.studentId,
            billId: examBillId,
            receivedBy: r.receivedBy || BURSAR_RECEIVER,
          });
        }
      } else {
        // Legacy broken Excel/Offline/SC Tuition receipt -> replaced cleanly by canonical ledger receipts
        retiredReceiptIds.push(r.id);
      }
      continue;
    }

    // Genuine live / post-Excel / Bank IPN / Daraja / UI receipt -> strictly preserve!
    const canonSid = resolveCanonicalStudentId(r.studentId, r.payerName);
    const updatedReceipt: FeeReceipt = {
      ...r,
      studentId: canonSid || r.studentId,
    };
    preservedLiveReceipts.push(updatedReceipt);
    if (refUpper) seenLiveRefKeys.add(refUpper);
    if (!r.isReversed && !gradRefSet.has(refUpper) && !isExamFeeReceipt(r)) {
      const targetSid = canonSid || r.studentId;
      liveExtraPaidBySid.set(targetSid, (liveExtraPaidBySid.get(targetSid) || 0) + (Number(r.amountPaid) || 0));
    }
  }

  // 3. Build offsetting PAID bills for preserved CDACC/KNEC exam receipts so Tuition balances stay untouched
  const examBillsMap = new Map<string, StudentFeeBill>();
  for (const er of preservedExamReceipts) {
    const bid = er.billId;
    const examYear = bid.endsWith("-2025") ? "2025" : "2026";
    const st = studentsMap.get(er.studentId);
    const existing = examBillsMap.get(bid);
    const amt = Number(er.amountPaid) || 0;
    if (!existing) {
      examBillsMap.set(bid, {
        id: bid,
        studentId: er.studentId,
        termId: `Y${examYear}-EXAM`,
        academicYearId: examYear,
        totalBilled: amt,
        totalAmount: amt,
        discount: 0,
        paidAmount: amt,
        balance: 0,
        status: "PAID",
        createdDate: er.date || `${examYear}-07-01`,
        items: [
          {
            id: `item-exm-${bid}`,
            feeCategory: "Examination",
            name: er.paymentReason || "KNEC / CDACC Examination Assessment Levy",
            amount: amt,
            votehead: "EXM",
          },
        ],
        ...(st ? { admissionNo: st.admissionNo, studentName: st.fullName } : {}),
      } as any);
    } else {
      existing.totalBilled += amt;
      existing.totalAmount = (existing.totalAmount || 0) + amt;
      existing.paidAmount += amt;
      if (existing.items?.[0]) existing.items[0].amount += amt;
    }
  }

  // 4. Generate canonical bills & receipts for all 456 enrollments using FIFO multi-term allocation
  const canonicalBills: StudentFeeBill[] = [];
  const generatedCanonicalReceipts: FeeReceipt[] = [];
  const liveExtraAppliedSids = new Set<string>();
  let globalRcpSeq = 1;

  for (const enr of UPDATED_LEDGER_ENROLLMENTS) {
    const isPc = enr.group === "PC";
    const liveExtra = !isPc && !liveExtraAppliedSids.has(enr.studentId)
      ? (liveExtraPaidBySid.get(enr.studentId) || 0)
      : 0;
    if (!isPc) liveExtraAppliedSids.add(enr.studentId);

    const totalExcelPaid = enr.terms.reduce((sum, t) => sum + (Number(t.paid) || 0), 0);
    let remainingCredit = totalExcelPaid + liveExtra;

    for (let i = 0; i < enr.terms.length; i++) {
      const term = enr.terms[i];
      const suffix = isPc ? `PC-${term.termId}` : term.termId;
      const billId = `FB-UPD-${enr.studentId}-${suffix}`;
      const academicYear = term.termId.startsWith("Y2025")
        ? "2025"
        : term.termId.startsWith("Y2027")
          ? "2027"
          : "2026";
      const netBilled = Math.max(0, term.billed - (term.discount || 0));
      const excessOpeningCredit = Math.max(0, (term.discount || 0) - term.billed);
      remainingCredit += excessOpeningCredit;
      const allocatedPaid = Math.min(netBilled, Math.max(0, remainingCredit));
      remainingCredit = Math.max(0, remainingCredit - allocatedPaid);
      const balance = Math.max(0, netBilled - allocatedPaid);
      const isLastTerm = i === enr.terms.length - 1;
      const overpaymentCredit = isLastTerm && remainingCredit > 0 ? remainingCredit : 0;

      const bill: StudentFeeBill = {
        id: billId,
        studentId: enr.studentId,
        termId: term.termId,
        academicYearId: academicYear,
        totalBilled: term.billed,
        totalAmount: term.billed,
        discount: term.discount || 0,
        ...(term.discount ? { discountReason: "Prior Balance Credit Brought Forward" } : {}),
        paidAmount: allocatedPaid,
        balance,
        status: computeStatus(netBilled, allocatedPaid),
        createdDate: term.date,
        items: makeBillItems(term, enr, billId),
        ...(overpaymentCredit > 0 ? { overpaymentCredit } : {}),
        admissionNo: enr.admissionNo,
        studentName: enr.studentName,
        termName: term.termName,
        billDate: term.date,
      } as any;
      canonicalBills.push(bill);

      // Generate receipt(s) for actual Excel cash payments in this term
      if (term.payments && term.payments.length > 0) {
        term.payments.forEach((p, idx) => {
          if (p.amount <= 0) return;
          const rId = `UPD-RCP-${enr.studentId}-${suffix}-${idx + 1}`;
          generatedCanonicalReceipts.push({
            id: rId,
            receiptNumber: `EITC/UPD/${String(globalRcpSeq++).padStart(4, "0")}`,
            manualReceiptNumber: p.rcp || undefined,
            studentId: enr.studentId,
            billId,
            amountPaid: p.amount,
            paymentMethod: "Cash",
            referenceNo: p.rcp ? `OFFLINE-UPD-${p.rcp}` : `UPD-PC-${enr.studentId}-${idx + 1}`,
            date: p.date || term.date,
            receivedBy: BURSAR_RECEIVER,
            payerName: enr.studentName,
            paymentReason: "Short Course / Computer Packages Fee",
            voteheadAccount: "Tuition & Short Courses",
            term: term.termId,
            notes: `${enr.courseName} (${enr.admissionNo})`,
          });
        });
      } else if (term.paid > 0) {
        const rId = `UPD-RCP-${enr.studentId}-${suffix}`;
        generatedCanonicalReceipts.push({
          id: rId,
          receiptNumber: `EITC/UPD/${String(globalRcpSeq++).padStart(4, "0")}`,
          studentId: enr.studentId,
          billId,
          amountPaid: term.paid,
          paymentMethod: term.paid >= 10000 ? "Bank Transfer" : "M-Pesa",
          referenceNo: `LEDGER-${enr.studentId}-${suffix}`,
          date: term.date,
          receivedBy: BURSAR_RECEIVER,
          payerName: enr.studentName,
          paymentReason: enr.group === "SHORT" ? "Short Course / Practical Fee" : "Tuition & Registration Fee",
          voteheadAccount: "Tuition Fees",
          term: term.termId,
          notes: term.note ? `${enr.courseName} | ${term.note}` : `${enr.courseName} (${enr.admissionNo})`,
        });
      }
    }
  }

  // 5. Add the 59 GRADUATION 2026 fee bills + Imarisha / NCBA receipts (KES 292,000)
  const graduationBills: StudentFeeBill[] = [];
  const graduationReceipts: FeeReceipt[] = [];
  for (const g of GRADUATION_2026_FEE_TXNS) {
    const billId = `FB-GRAD-2026-${String(g.row).padStart(2, "0")}`;
    const refUpper = (g.referenceNo || "").toUpperCase();
    graduationBills.push({
      id: billId,
      studentId: g.studentId,
      termId: "Y2026-GRAD",
      academicYearId: "2026",
      totalBilled: g.amount,
      totalAmount: g.amount,
      discount: 0,
      paidAmount: g.amount,
      balance: 0,
      status: "PAID",
      createdDate: g.date,
      items: [
        {
          id: `item-grad-${g.row}`,
          feeCategory: "Graduation",
          name: "1st Annual Graduation & Convocation Fee (Class of 2026)",
          amount: g.amount,
          votehead: "GRAD",
        },
      ],
      admissionNo: g.admissionNo || "KASARANI",
      studentName: g.studentName,
      termName: "Graduation Ceremony 2026",
      billDate: g.date,
    } as any);

    if (!refUpper || !seenLiveRefKeys.has(refUpper)) {
      const bankLabel = g.bank === "NCBA" ? "NCBA Bank" : "Imarisha SACCO";
      const isMpesaCode = /^U[A-Z0-9]{7,}/.test(refUpper);
      graduationReceipts.push({
        id: `GRAD-RCP-2026-${String(g.row).padStart(2, "0")}`,
        receiptNumber: `EITC/GRAD/26/${String(g.row).padStart(3, "0")}`,
        studentId: g.studentId,
        billId,
        amountPaid: g.amount,
        paymentMethod: isMpesaCode ? "M-Pesa" : "Bank Transfer",
        referenceNo: g.referenceNo || `GRAD-REF-2026-${g.row}`,
        date: g.date,
        receivedBy: BURSAR_RECEIVER,
        payerName: g.studentName,
        accountPaidTo: bankLabel,
        paymentReason: "Graduation Gown & Ceremony Fee",
        voteheadAccount: "Graduation & Convocation",
        term: "Y2026-GRAD",
        notes: `Bank/Channel: ${bankLabel} | Adm: ${g.admissionNo || "Pending"}`,
      });
    }
  }

  // 6. Retire orphan, corrupted, and replaced old Excel/BILL-S bills while keeping genuine new live-UI bills
  const preservedNonLedgerBills: StudentFeeBill[] = [];
  const retiredBillIds: string[] = [];
  const twinSet = new Set(Object.keys(LEGACY_TWIN_TO_CANONICAL));
  const seenGeneratedBillIds = new Set([
    ...canonicalBills.map((b) => b.id),
    ...graduationBills.map((b) => b.id),
    ...Array.from(examBillsMap.keys()),
  ]);

  for (const b of initialBills) {
    if (!b || !b.id) continue;
    if (seenGeneratedBillIds.has(b.id) || String(b.id).startsWith("FB-UPD-") || String(b.id).startsWith("FB-GRAD-2026-") || String(b.id).startsWith("FB-EXAM-")) {
      retiredBillIds.push(b.id);
      continue;
    }

    const sid = String(b.studentId || "");
    const existsInStudents = studentsMap.has(sid);
    const isCorruptedBill =
      !existsInStudents ||
      canonicalLedgerSids.has(sid) ||
      twinSet.has(sid) ||
      String(b.id).startsWith("FB-STU-") ||
      String(b.id).startsWith("FB-PC-") ||
      (String(b.id).startsWith("BILL-S-") && (Number(b.totalBilled) || 0) > 100000);

    if (isCorruptedBill) {
      retiredBillIds.push(b.id);
      continue;
    }

    // Keep legitimate non-Excel live-created bill
    preservedNonLedgerBills.push(b);
  }

  const finalBills: StudentFeeBill[] = [
    ...canonicalBills,
    ...graduationBills,
    ...Array.from(examBillsMap.values()),
    ...preservedNonLedgerBills,
  ];

  const finalReceipts: FeeReceipt[] = [
    ...generatedCanonicalReceipts,
    ...graduationReceipts,
    ...preservedExamReceipts,
    ...preservedLiveReceipts,
  ];

  // 7. Recompute & sync student financial summaries (both canonical students and legacy twin records)
  const billsByStudent = new Map<string, StudentFeeBill[]>();
  for (const b of finalBills) {
    const arr = billsByStudent.get(b.studentId) || [];
    arr.push(b);
    billsByStudent.set(b.studentId, arr);
  }
  const receiptsByStudent = new Map<string, FeeReceipt[]>();
  for (const r of finalReceipts) {
    if (r.isReversed) continue;
    const arr = receiptsByStudent.get(r.studentId) || [];
    arr.push(r);
    receiptsByStudent.set(r.studentId, arr);
  }

  const summaryByCanonicalSid = new Map<
    string,
    { totalBilled: number; totalPaid: number; balance: number; feeStanding: "Paid" | "Partial" | "Unpaid" }
  >();

  for (const st of allStudentsList) {
    const stBills = billsByStudent.get(st.id) || [];
    if (stBills.length === 0) continue;
    const stReceipts = receiptsByStudent.get(st.id) || [];

    const totalNetBilled = stBills.reduce(
      (sum, b) => sum + Math.max(0, (Number(b.totalBilled) || Number(b.totalAmount) || 0) - (Number(b.discount) || 0)),
      0
    );
    const totalBillsPaid = stBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
    const totalReceiptsCash = stReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const effectivePaid = Math.max(totalBillsPaid, totalReceiptsCash);
    const balance = stBills.reduce((sum, b) => sum + Math.max(0, Number(b.balance) || 0), 0);
    const standing: "Paid" | "Partial" | "Unpaid" =
      balance <= 0 ? "Paid" : effectivePaid > 0 ? "Partial" : "Unpaid";

    (st as any).totalBilled = totalNetBilled;
    st.totalFeesCharged = totalNetBilled;
    st.totalPaid = effectivePaid;
    st.balance = balance;
    (st as any).feeBalance = balance;
    st.feeStanding = standing;
    st.isExamDebarred = balance > 0;
    summaryByCanonicalSid.set(st.id, {
      totalBilled: totalNetBilled,
      totalPaid: effectivePaid,
      balance,
      feeStanding: standing,
    });
  }

  // Mirror summary onto legacy twin S-* records so Dossier views show exact real balance without duplicate bills
  for (const st of allStudentsList) {
    const canonId = LEGACY_TWIN_TO_CANONICAL[st.id];
    if (!canonId) continue;
    const summary = summaryByCanonicalSid.get(canonId);
    (st as any).canonicalBillingStudentId = canonId;
    if (summary) {
      (st as any).totalBilled = summary.totalBilled;
      st.totalFeesCharged = summary.totalBilled;
      st.totalPaid = summary.totalPaid;
      st.balance = summary.balance;
      (st as any).feeBalance = summary.balance;
      st.feeStanding = summary.feeStanding;
      st.isExamDebarred = summary.balance > 0;
    } else {
      (st as any).totalBilled = 0;
      st.totalFeesCharged = 0;
      st.totalPaid = 0;
      st.balance = 0;
      (st as any).feeBalance = 0;
      st.feeStanding = "Paid";
      st.isExamDebarred = false;
    }
  }

  const totalBilledSum = finalBills.reduce((s, b) => s + (Number(b.totalBilled) || 0), 0);
  const totalPaidSum = finalBills.reduce((s, b) => s + (Number(b.paidAmount) || 0), 0);
  const totalBalanceSum = finalBills.reduce((s, b) => s + (Number(b.balance) || 0), 0);

  return {
    version: UPDATED_LEDGER_VERSION,
    students: allStudentsList,
    feeBills: finalBills,
    feeReceipts: finalReceipts,
    retiredBillIds: retiredBillIds.filter((id) => !seenGeneratedBillIds.has(id)),
    retiredReceiptIds,
    stats: {
      version: UPDATED_LEDGER_VERSION,
      changed: true,
      addedStudentsCount,
      retiredOrphanAndDupBillsCount: retiredBillIds.length,
      rebuiltCanonicalBillsCount: canonicalBills.length + graduationBills.length + examBillsMap.size,
      preservedLiveReceiptsCount: preservedLiveReceipts.length,
      preservedExamReceiptsCount: preservedExamReceipts.length,
      generatedCanonicalReceiptsCount: generatedCanonicalReceipts.length,
      generatedGraduationReceiptsCount: graduationReceipts.length,
      totalBilledSum,
      totalPaidSum,
      totalBalanceSum,
    },
  };
}
