/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Canonical Institutional Financial Ledger & Statistics Engine
 * Single source of truth for Dashboard, Bursar Finance Suite, Academic Reports,
 * Data Consistency Audits, and Live Server/Client Sync.
 */

import { FeeReceipt, SchoolExpense, Student, StudentFeeBill } from "../types";

export type BillGroup = "MAIN" | "PC" | "EXAM" | "GRAD";

export function getBillGrossAmount(bill: Partial<StudentFeeBill> | any): number {
  const raw = Number(bill?.totalBilled ?? bill?.totalAmount ?? 0);
  return Number.isFinite(raw) ? Math.max(0, raw) : 0;
}

export function getBillDeductions(bill: Partial<StudentFeeBill> | any): number {
  const discount = Number(bill?.discount) || 0;
  const scholarship = Number(bill?.scholarship) || 0;
  const sum = discount + scholarship;
  return Number.isFinite(sum) ? Math.max(0, sum) : 0;
}

export function getBillNetPayable(bill: Partial<StudentFeeBill> | any): number {
  return Math.max(0, getBillGrossAmount(bill) - getBillDeductions(bill));
}

export function getBillExcessDiscountCredit(bill: Partial<StudentFeeBill> | any): number {
  return Math.max(0, getBillDeductions(bill) - getBillGrossAmount(bill));
}

export function getBillBalance(bill: Partial<StudentFeeBill> | any): number {
  if (bill?.balance !== undefined && bill?.balance !== null && bill?.balance !== "") {
    const b = Number(bill.balance);
    if (Number.isFinite(b)) return Math.max(0, b);
  }
  return Math.max(0, getBillNetPayable(bill) - (Number(bill?.paidAmount) || 0));
}

export function getBillGroup(billId?: string, termId?: string): BillGroup {
  const id = String(billId || "");
  const term = String(termId || "");
  if (id.includes("-PC-")) return "PC";
  if (id.startsWith("FB-EXAM-") || term.endsWith("-EXAM")) return "EXAM";
  if (id.startsWith("FB-GRAD-") || term.endsWith("-GRAD")) return "GRAD";
  return "MAIN";
}

function getReceiptGroup(receipt: Partial<FeeReceipt> | any, billGroupById: Map<string, BillGroup>): BillGroup {
  const bid = String(receipt?.billId || "");
  if (bid && billGroupById.has(bid)) {
    return billGroupById.get(bid)!;
  }
  const id = String(receipt?.id || "");
  const reason = String(receipt?.paymentReason || "").toLowerCase();
  const term = String(receipt?.term || receipt?.termId || "");
  if (id.includes("-PC-") || bid.includes("-PC-")) return "PC";
  if (id.startsWith("EXAM-RCP-") || bid.startsWith("FB-EXAM-") || reason.includes("examination levy") || term.endsWith("-EXAM")) {
    return "EXAM";
  }
  if (id.startsWith("GRAD-RCP-") || bid.startsWith("FB-GRAD-") || term.endsWith("-GRAD")) {
    return "GRAD";
  }
  return "MAIN";
}

function compareBillsChronological(a: StudentFeeBill, b: StudentFeeBill): number {
  const aGroupOrder = getBillGroup(a.id, a.termId) === "MAIN" ? 0 : 1;
  const bGroupOrder = getBillGroup(b.id, b.termId) === "MAIN" ? 0 : 1;
  if (aGroupOrder !== bGroupOrder) return aGroupOrder - bGroupOrder;

  const ayA = String(a.academicYearId || (a as any).createdDate || "").slice(0, 4);
  const ayB = String(b.academicYearId || (b as any).createdDate || "").slice(0, 4);
  if (ayA !== ayB) return ayA.localeCompare(ayB);

  const dA = String((a as any).createdDate || (a as any).billDate || a.termId || "");
  const dB = String((b as any).createdDate || (b as any).billDate || b.termId || "");
  return dA.localeCompare(dB);
}

export function getStudentNetBalance(student: Partial<Student> | any, feeBills: StudentFeeBill[]): {
  totalBilled: number;
  totalPaid: number;
  balance: number;
  prepaid: number;
} {
  if (!student) return { totalBilled: 0, totalPaid: 0, balance: 0, prepaid: 0 };
  const targetId = (student as any).canonicalBillingStudentId || student.id;
  const stBills = (Array.isArray(feeBills) ? feeBills : []).filter((b) => b && b.studentId === targetId);
  if (stBills.length > 0) {
    const totalBilled = stBills.reduce((sum, b) => sum + getBillNetPayable(b), 0);
    const totalPaid = stBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
    const balance = stBills.reduce((sum, b) => sum + getBillBalance(b), 0);
    const prepaid = stBills.reduce((sum, b) => sum + (Number((b as any).overpaymentCredit) || 0), 0) || Number(student.prepaid || 0);
    return { totalBilled, totalPaid, balance, prepaid };
  }
  const billed = Math.max(0, Number(student.totalFeesCharged ?? (student as any).totalBilled ?? 0));
  const paid = Math.max(0, Number(student.totalPaid ?? 0));
  const bal = Math.max(0, Number(student.balance ?? (student as any).feeBalance ?? 0));
  const prepaid = Math.max(0, Number(student.prepaid ?? 0));
  return { totalBilled: billed, totalPaid: paid, balance: bal, prepaid };
}

/**
 * Reconciles all student fee bills against non-reversed receipts using bill-targeted
 * + chronological FIFO allocation within each fee group (MAIN, PC, EXAM, GRAD),
 * then synchronizes student financial summary fields atomically.
 */
export function reconcileStudentLedgers(params: {
  students: Student[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
}): {
  students: Student[];
  feeBills: StudentFeeBill[];
  billsChanged: boolean;
  studentsChanged: boolean;
} {
  const { students, feeBills, feeReceipts } = params;

  const billGroupById = new Map<string, BillGroup>();
  const billsByStudent = new Map<string, StudentFeeBill[]>();
  for (const b of feeBills) {
    if (!b || !b.id) continue;
    billGroupById.set(b.id, getBillGroup(b.id, b.termId));
    if (b.studentId) {
      const arr = billsByStudent.get(b.studentId) || [];
      arr.push(b);
      billsByStudent.set(b.studentId, arr);
    }
  }

  const validReceiptsByStudent = new Map<string, FeeReceipt[]>();
  for (const r of feeReceipts) {
    if (!r || r.isReversed || !r.studentId) continue;
    const arr = validReceiptsByStudent.get(r.studentId) || [];
    arr.push(r);
    validReceiptsByStudent.set(r.studentId, arr);
  }

  const updatedBillById = new Map<string, StudentFeeBill>();
  let billsChanged = false;

  for (const [studentId, stBillsRaw] of billsByStudent.entries()) {
    const stBills = [...stBillsRaw].sort(compareBillsChronological);
    const stReceipts = validReceiptsByStudent.get(studentId) || [];

    // Group bills by domain (MAIN, PC, EXAM, GRAD) so computer packages, exams & graduations don't distort tuition
    const billsByGroup = new Map<BillGroup, StudentFeeBill[]>();
    for (const b of stBills) {
      const g = getBillGroup(b.id, b.termId);
      const list = billsByGroup.get(g) || [];
      list.push(b);
      billsByGroup.set(g, list);
    }

    const receiptsByGroup = new Map<BillGroup, FeeReceipt[]>();
    for (const r of stReceipts) {
      const g = getReceiptGroup(r, billGroupById);
      const targetGroup: BillGroup = billsByGroup.has(g) ? g : (billsByGroup.has("MAIN") ? "MAIN" : g);
      const list = receiptsByGroup.get(targetGroup) || [];
      list.push(r);
      receiptsByGroup.set(targetGroup, list);
    }

    // Track remaining general overpayment pool after group reconciliation
    let mainOverflowCredit = 0;

    const groupsToProcess: BillGroup[] = ["EXAM", "GRAD", "PC", "MAIN"];
    for (const group of groupsToProcess) {
      const groupBills = billsByGroup.get(group) || [];
      if (groupBills.length === 0) {
        const orphanedGroupReceipts = receiptsByGroup.get(group) || [];
        if (orphanedGroupReceipts.length > 0 && billsByGroup.has("MAIN")) {
          mainOverflowCredit += orphanedGroupReceipts.reduce((s, r) => s + (Number(r.amountPaid) || 0), 0);
        }
        continue;
      }

      const groupReceipts = receiptsByGroup.get(group) || [];
      const groupBillIdSet = new Set(groupBills.map((b) => b.id));

      // If no receipts exist anywhere for this student AND bills already store paidAmount/balance, preserve manual bill state
      // EXCEPT recalculate balance & status consistently against netPayable
      if (stReceipts.length === 0) {
        for (const b of groupBills) {
          const gross = getBillGrossAmount(b);
          const net = getBillNetPayable(b);
          const paid = Math.min(net, Math.max(0, Number(b.paidAmount) || 0));
          const bal = Math.max(0, net - paid);
          const status: "PAID" | "PARTIAL" | "UNPAID" = bal <= 0 ? "PAID" : (paid > 0 ? "PARTIAL" : "UNPAID");
          if (
            b.totalBilled !== gross ||
            b.paidAmount !== paid ||
            b.balance !== bal ||
            b.status !== status
          ) {
            billsChanged = true;
            updatedBillById.set(b.id, {
              ...b,
              totalBilled: gross,
              totalAmount: gross,
              paidAmount: paid,
              balance: bal,
              status,
            });
          } else {
            updatedBillById.set(b.id, b);
          }
        }
        continue;
      }

      const directPaidByBill = new Map<string, number>();
      let unallocatedPool = 0;

      for (const b of groupBills) {
        unallocatedPool += getBillExcessDiscountCredit(b);
      }
      if (group === "MAIN") {
        unallocatedPool += mainOverflowCredit;
      }

      for (const r of groupReceipts) {
        const amt = Number(r.amountPaid) || 0;
        if (r.billId && groupBillIdSet.has(r.billId) && amt > 0) {
          directPaidByBill.set(r.billId, (directPaidByBill.get(r.billId) || 0) + amt);
        } else {
          unallocatedPool += amt;
        }
      }

      // First cap direct bill allocations to netPayable; any bill excess rolls over chronologically within this group
      const firstPassPaid = new Map<string, number>();
      for (const b of groupBills) {
        const net = getBillNetPayable(b);
        const direct = directPaidByBill.get(b.id) || 0;
        const applied = Math.min(net, Math.max(0, direct));
        const excess = Math.max(0, direct - applied);
        unallocatedPool += excess;
        firstPassPaid.set(b.id, applied);
      }

      // Handle negative direct reversals safely
      if (unallocatedPool < 0) {
        let deficit = Math.abs(unallocatedPool);
        unallocatedPool = 0;
        for (let i = groupBills.length - 1; i >= 0 && deficit > 0; i--) {
          const b = groupBills[i];
          const cur = firstPassPaid.get(b.id) || 0;
          const cut = Math.min(cur, deficit);
          firstPassPaid.set(b.id, cur - cut);
          deficit -= cut;
        }
      }

      // Second pass: allocate unallocatedPool + rollover FIFO across unpaid bills in this group
      for (let i = 0; i < groupBills.length; i++) {
        const b = groupBills[i];
        const gross = getBillGrossAmount(b);
        const net = getBillNetPayable(b);
        const basePaid = firstPassPaid.get(b.id) || 0;
        const remainingDue = Math.max(0, net - basePaid);
        const extra = unallocatedPool > 0 ? Math.min(remainingDue, unallocatedPool) : 0;
        unallocatedPool = Math.max(0, unallocatedPool - extra);

        const finalPaid = basePaid + extra;
        const finalBal = Math.max(0, net - finalPaid);
        const isLastBill = i === groupBills.length - 1;
        const overpaymentCredit = isLastBill && unallocatedPool > 0 ? unallocatedPool : 0;
        const expectedStatus: "PAID" | "PARTIAL" | "UNPAID" =
          finalBal <= 0 ? "PAID" : (finalPaid > 0 ? "PARTIAL" : "UNPAID");

        const existingCredit = Number((b as any).overpaymentCredit) || 0;
        if (
          b.totalBilled !== gross ||
          b.paidAmount !== finalPaid ||
          b.balance !== finalBal ||
          b.status !== expectedStatus ||
          existingCredit !== overpaymentCredit
        ) {
          billsChanged = true;
          const nextBill: StudentFeeBill & { overpaymentCredit?: number } = {
            ...b,
            totalBilled: gross,
            totalAmount: gross,
            paidAmount: finalPaid,
            balance: finalBal,
            status: expectedStatus,
          };
          if (overpaymentCredit > 0) {
            nextBill.overpaymentCredit = overpaymentCredit;
          } else {
            delete nextBill.overpaymentCredit;
          }
          updatedBillById.set(b.id, nextBill);
        } else {
          updatedBillById.set(b.id, b);
        }
      }
    }
  }

  const nextBills = billsChanged
    ? feeBills.map((b) => (b && b.id && updatedBillById.has(b.id) ? updatedBillById.get(b.id)! : b))
    : feeBills;

  // Rebuild student summary map from updated bills & valid receipts
  const nextBillsByStudent = new Map<string, StudentFeeBill[]>();
  for (const b of nextBills) {
    if (!b?.studentId) continue;
    const arr = nextBillsByStudent.get(b.studentId) || [];
    arr.push(b);
    nextBillsByStudent.set(b.studentId, arr);
  }

  const summaryByStudentId = new Map<
    string,
    { totalBilled: number; totalPaid: number; balance: number; prepaid: number; feeStanding: "Paid" | "Partial" | "Unpaid" }
  >();

  for (const st of students) {
    if (!st?.id) continue;
    const stBills = nextBillsByStudent.get(st.id) || [];
    if (stBills.length === 0) continue;

    const totalNetBilled = stBills.reduce((sum, b) => sum + getBillNetPayable(b), 0);
    const billsPaidSum = stBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
    const receiptsSum = (validReceiptsByStudent.get(st.id) || []).reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const effectivePaid = Math.max(billsPaidSum, receiptsSum);
    const balance = stBills.reduce((sum, b) => sum + getBillBalance(b), 0);
    const billPrepaid = stBills.reduce((sum, b) => sum + (Number((b as any).overpaymentCredit) || 0), 0);
    const prepaid = Math.max(billPrepaid, Math.max(0, receiptsSum - totalNetBilled));
    const feeStanding: "Paid" | "Partial" | "Unpaid" =
      balance <= 0 ? "Paid" : effectivePaid > 0 ? "Partial" : "Unpaid";

    summaryByStudentId.set(st.id, {
      totalBilled: totalNetBilled,
      totalPaid: effectivePaid,
      balance,
      prepaid,
      feeStanding,
    });
  }

  let studentsChanged = false;
  const nextStudents = students.map((st) => {
    if (!st) return st;
    const canonicalId = (st as any).canonicalBillingStudentId || st.id;
    const summary = summaryByStudentId.get(canonicalId);

    if (!summary) {
      // Twin record whose canonical student has 0 bills OR regular student without bills
      if ((st as any).canonicalBillingStudentId) {
        if (st.balance !== 0 || st.totalPaid !== 0 || st.feeStanding !== "Paid" || st.isExamDebarred) {
          studentsChanged = true;
          return {
            ...st,
            totalBilled: 0,
            totalFeesCharged: 0,
            totalPaid: 0,
            balance: 0,
            feeBalance: 0,
            prepaid: 0,
            feeStanding: "Paid" as const,
            isExamDebarred: false,
          } as Student;
        }
      }
      return st;
    }

    const debarred = summary.balance > 0;
    const prevFeeBal = (st as any).feeBalance;
    const prevTotalBilled = (st as any).totalBilled;
    if (
      st.balance !== summary.balance ||
      prevFeeBal !== summary.balance ||
      st.totalPaid !== summary.totalPaid ||
      st.totalFeesCharged !== summary.totalBilled ||
      prevTotalBilled !== summary.totalBilled ||
      (st.prepaid || 0) !== summary.prepaid ||
      st.feeStanding !== summary.feeStanding ||
      st.isExamDebarred !== debarred
    ) {
      studentsChanged = true;
      return {
        ...st,
        totalBilled: summary.totalBilled,
        totalFeesCharged: summary.totalBilled,
        totalPaid: summary.totalPaid,
        balance: summary.balance,
        feeBalance: summary.balance,
        prepaid: summary.prepaid,
        feeStanding: summary.feeStanding,
        isExamDebarred: debarred,
      } as Student;
    }
    return st;
  });

  return {
    students: nextStudents,
    feeBills: nextBills,
    billsChanged,
    studentsChanged,
  };
}

/**
 * Applies a single payment amount in chronological FIFO order across one student's
 * unpaid bills (never duplicating the payment across multiple term bills).
 */
export function applyPaymentToStudentBillsFIFO(
  feeBills: StudentFeeBill[],
  studentId: string,
  amount: number,
  preferredBillId?: string
): {
  updatedBills: StudentFeeBill[];
  primaryBillId: string;
  appliedTotal: number;
  excessPrepaid: number;
} {
  let remaining = Math.max(0, Number(amount) || 0);
  let appliedTotal = 0;
  let primaryBillId = "";

  const targetBills = feeBills
    .filter((b) => b && b.studentId === studentId && getBillBalance(b) > 0)
    .sort((a, b) => {
      if (preferredBillId) {
        if (a.id === preferredBillId) return -1;
        if (b.id === preferredBillId) return 1;
      }
      return compareBillsChronological(a, b);
    });

  const editsById = new Map<string, StudentFeeBill>();
  for (let i = 0; i < targetBills.length && remaining > 0; i++) {
    const b = targetBills[i];
    const gross = getBillGrossAmount(b);
    const net = getBillNetPayable(b);
    const bal = getBillBalance(b);
    const applied = Math.min(bal, remaining);
    if (applied <= 0) continue;

    if (!primaryBillId) primaryBillId = b.id;
    const nextPaid = (Number(b.paidAmount) || 0) + applied;
    const nextBal = Math.max(0, net - nextPaid);
    remaining -= applied;
    appliedTotal += applied;

    editsById.set(b.id, {
      ...b,
      totalBilled: gross,
      totalAmount: gross,
      paidAmount: nextPaid,
      balance: nextBal,
      status: nextBal <= 0 ? "PAID" : "PARTIAL",
    });
  }

  // Record excess overpayment credit cleanly on the student's last bill if all bills are cleared
  if (remaining > 0) {
    const allStudentBills = feeBills.filter((b) => b && b.studentId === studentId).sort(compareBillsChronological);
    const lastBill = allStudentBills[allStudentBills.length - 1];
    if (lastBill) {
      const currentVersion = editsById.get(lastBill.id) || lastBill;
      if (!primaryBillId) primaryBillId = currentVersion.id;
      editsById.set(currentVersion.id, {
        ...currentVersion,
        overpaymentCredit: (Number((currentVersion as any).overpaymentCredit) || 0) + remaining,
      } as any);
    }
  }

  const updatedBills = feeBills.map((b) => (b && editsById.has(b.id) ? editsById.get(b.id)! : b));
  return {
    updatedBills,
    primaryBillId: primaryBillId || `BILL-${studentId}`,
    appliedTotal,
    excessPrepaid: remaining,
  };
}

/**
 * Applies a fee waiver / discount in chronological FIFO order across a student's unpaid bills.
 */
export function applyWaiverToStudentBillsFIFO(
  feeBills: StudentFeeBill[],
  studentId: string,
  waiverAmount: number,
  reason: string
): StudentFeeBill[] {
  let remaining = Math.max(0, Number(waiverAmount) || 0);
  const unpaidBills = feeBills
    .filter((b) => b && b.studentId === studentId && getBillBalance(b) > 0)
    .sort(compareBillsChronological);

  const editsById = new Map<string, StudentFeeBill>();
  for (const b of unpaidBills) {
    if (remaining <= 0) break;
    const bal = getBillBalance(b);
    const applied = Math.min(bal, remaining);
    const nextDiscount = (Number(b.discount) || 0) + applied;
    const gross = getBillGrossAmount(b);
    const nextNet = Math.max(0, gross - nextDiscount - (Number(b.scholarship) || 0));
    const nextBal = Math.max(0, nextNet - (Number(b.paidAmount) || 0));
    remaining -= applied;

    editsById.set(b.id, {
      ...b,
      totalBilled: gross,
      totalAmount: gross,
      discount: nextDiscount,
      discountReason: reason,
      balance: nextBal,
      status: nextBal <= 0 ? "PAID" : (Number(b.paidAmount) > 0 ? "PARTIAL" : "UNPAID"),
    });
  }

  return feeBills.map((b) => (b && editsById.has(b.id) ? editsById.get(b.id)! : b));
}

export interface InstitutionalFinanceSummary {
  totalBilled: number;
  totalPaid: number;
  totalPaidOnBills: number;
  totalReceiptsCollected: number;
  pendingFees: number;
  collectionRate: number;
  collectionRateExact: string;
  fullyPaidCount: number;
  partialPaidCount: number;
  unpaidCount: number;
  validReceiptsCount: number;
  mpesaSum: number;
  bankSum: number;
  cashSum: number;
  otherSum: number;
  mpesaPct: number;
  bankPct: number;
  cashPct: number;
  otherPct: number;
  paymentChannelBreakdown: Array<{ name: string; amount: number }>;
  recentReceipts: FeeReceipt[];
  totalExpenses: number;
  netOperatingSurplus: number;
  netMarginExact: string;
  arrearsStudentsCount: number;
  termlyBreakdown: Array<{ term: string; Invoiced: number; Collected: number; Arrears: number }>;
}

/**
 * Computes consistent institutional financial KPIs & analytics directly from stored bills, receipts, expenses, and students.
 */
export function computeInstitutionalFinanceSummary(params: {
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  expenses?: SchoolExpense[];
  students?: Student[];
}): InstitutionalFinanceSummary {
  const bills = Array.isArray(params.feeBills) ? params.feeBills.filter(Boolean) : [];
  const receipts = Array.isArray(params.feeReceipts) ? params.feeReceipts.filter(Boolean) : [];
  const expenses = Array.isArray(params.expenses) ? params.expenses.filter(Boolean) : [];
  const students = Array.isArray(params.students) ? params.students.filter(Boolean) : [];

  const validReceipts = receipts.filter((r) => !r.isReversed);

  const totalBilled = bills.reduce((sum, b) => sum + getBillNetPayable(b), 0);
  const totalPaidOnBills = bills.reduce((sum, b) => sum + Math.max(0, Number(b.paidAmount) || 0), 0);
  const pendingFees = bills.reduce((sum, b) => sum + getBillBalance(b), 0);

  const totalReceiptsCollected = validReceipts.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
  const totalPaid = validReceipts.length > 0 ? totalReceiptsCollected : totalPaidOnBills;

  // Collection index strictly measures billed fees settled across active bills so Student A's overpayment never hides Student B's arrears
  const billedSettled = Math.max(0, totalBilled - pendingFees);
  const rawRate = totalBilled > 0 ? (billedSettled / totalBilled) * 100 : 0;
  const collectionRate = Math.min(100, Math.round(rawRate));
  const collectionRateExact = Math.min(100, rawRate).toFixed(1);

  const fullyPaidCount = bills.filter(
    (b) => getBillBalance(b) <= 0 || b.status === "PAID" || b.status === "Paid"
  ).length;
  const partialPaidCount = bills.filter(
    (b) =>
      (Number(b.paidAmount) || 0) > 0 &&
      getBillBalance(b) > 0 &&
      b.status !== "PAID" &&
      b.status !== "Paid"
  ).length;
  const unpaidCount = bills.filter(
    (b) =>
      (Number(b.paidAmount) || 0) <= 0 &&
      getBillBalance(b) > 0 &&
      b.status !== "PAID" &&
      b.status !== "Paid"
  ).length;

  let mpesaSum = 0;
  let bankSum = 0;
  let cashSum = 0;
  let otherSum = 0;
  for (const r of validReceipts) {
    const amt = Number(r.amountPaid) || 0;
    const m = String(r.paymentMethod || "").toLowerCase();
    if (m.includes("mpesa") || m.includes("m-pesa")) mpesaSum += amt;
    else if (m.includes("bank") || m.includes("transfer") || m.includes("eft") || m.includes("rtgs") || m.includes("slip")) bankSum += amt;
    else if (m.includes("cash")) cashSum += amt;
    else otherSum += amt;
  }

  const mpesaPct = totalReceiptsCollected > 0 ? Math.round((mpesaSum / totalReceiptsCollected) * 100) : 0;
  const bankPct = totalReceiptsCollected > 0 ? Math.round((bankSum / totalReceiptsCollected) * 100) : 0;
  const cashPct = totalReceiptsCollected > 0 ? Math.round((cashSum / totalReceiptsCollected) * 100) : 0;
  const otherPct = totalReceiptsCollected > 0 ? Math.max(0, 100 - mpesaPct - bankPct - cashPct) : 0;

  const paymentChannelBreakdown = [
    { name: "M-Pesa (NCBA 888880)", amount: mpesaSum },
    { name: "NCBA Bank Deposit", amount: bankSum },
    { name: "Physical Receipt Book (Cash)", amount: cashSum },
    ...(otherSum > 0 ? [{ name: "Other Electronic / Cheque", amount: otherSum }] : []),
  ];

  // Sort receipts newest-date first cleanly regardless of push vs unshift insertion order
  const recentReceipts = [...validReceipts]
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .slice(0, 6);

  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const netOperatingSurplus = totalPaid - totalExpenses;
  const netMarginExact = totalPaid > 0 ? ((netOperatingSurplus / totalPaid) * 100).toFixed(1) : "0.0";

  // Count non-twin students who actually owe fees
  const arrearsStudentIds = new Set<string>();
  for (const b of bills) {
    if (getBillBalance(b) > 0 && b.studentId) arrearsStudentIds.add(b.studentId);
  }
  const arrearsStudentsCount =
    students.length > 0
      ? students.filter(
          (st) =>
            st &&
            !(st as any).canonicalBillingStudentId &&
            (arrearsStudentIds.has(st.id) || Number(st.balance || 0) > 0)
        ).length
      : arrearsStudentIds.size;

  // Real term-by-term aggregation from stored bills
  const termGroups = new Map<string, { invoiced: number; collected: number; arrears: number }>();
  for (const b of bills) {
    const label = String((b as any).termName || b.termId || b.academicYearId || "Current Term");
    const cur = termGroups.get(label) || { invoiced: 0, collected: 0, arrears: 0 };
    cur.invoiced += getBillNetPayable(b);
    cur.collected += Math.max(0, Number(b.paidAmount) || 0);
    cur.arrears += getBillBalance(b);
    termGroups.set(label, cur);
  }
  const termlyBreakdown = Array.from(termGroups.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([term, vals]) => ({
      term,
      Invoiced: Number((vals.invoiced / 1000000).toFixed(2)),
      Collected: Number((vals.collected / 1000000).toFixed(2)),
      Arrears: Number((vals.arrears / 1000000).toFixed(2)),
    }));

  return {
    totalBilled,
    totalPaid,
    totalPaidOnBills,
    totalReceiptsCollected,
    pendingFees,
    collectionRate,
    collectionRateExact,
    fullyPaidCount,
    partialPaidCount,
    unpaidCount,
    validReceiptsCount: validReceipts.length,
    mpesaSum,
    bankSum,
    cashSum,
    otherSum,
    mpesaPct,
    bankPct,
    cashPct,
    otherPct,
    paymentChannelBreakdown,
    recentReceipts,
    totalExpenses,
    netOperatingSurplus,
    netMarginExact,
    arrearsStudentsCount,
    termlyBreakdown,
  };
}
