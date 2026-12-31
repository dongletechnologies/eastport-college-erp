import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  applyPaymentToStudentBillsFIFO,
  applyWaiverToStudentBillsFIFO,
  computeInstitutionalFinanceSummary,
  getStudentNetBalance,
  reconcileStudentLedgers,
} from "../src/utils/institutionalMetrics";
import { DataConsistencyService } from "../src/services/dataConsistencyService";
import { DataPoolingService } from "../src/services/dataPoolingService";
import { FeeReceipt, Gender, Student, StudentFeeBill, StudentStatus } from "../src/types";

const rootDir = process.cwd();

describe("Data Consistency, Storage Integrity & Real Statistics Accuracy", () => {
  it("1. Multi-term receipt overflow reconciles FIFO without double-counting and handles reversals cleanly", () => {
    const student: Student = {
      id: "STU-TEST-01",
      admissionNo: "EITC/DPTT/001/026",
      fullName: "Grace Chebet",
      gender: Gender.FEMALE,
      dateOfBirth: "2003-01-15",
      classId: "HLTH-D-PTT",
      streamId: "HLTH-D-PTT-M",
      status: StudentStatus.ACTIVE,
      admissionDate: "2026-01-05",
      balance: 45000,
    };

    const bills: StudentFeeBill[] = [
      {
        id: "FB-UPD-STU-TEST-01-Y2026-T1",
        studentId: "STU-TEST-01",
        termId: "Y2026-T1",
        academicYearId: "2026",
        totalBilled: 20000,
        discount: 0,
        paidAmount: 0,
        balance: 20000,
        status: "UNPAID",
      },
      {
        id: "FB-UPD-STU-TEST-01-Y2026-T2",
        studentId: "STU-TEST-01",
        termId: "Y2026-T2",
        academicYearId: "2026",
        totalBilled: 25000,
        discount: 0,
        paidAmount: 0,
        balance: 25000,
        status: "UNPAID",
      },
    ];

    // Receipt posted to Term 1 exceeds Term 1 by KES 5,000 -> must roll cleanly into Term 2 ONLY (total paid = 25,000, bal = 20,000)
    const receipts: FeeReceipt[] = [
      {
        id: "REC-01",
        studentId: "STU-TEST-01",
        billId: "FB-UPD-STU-TEST-01-Y2026-T1",
        amountPaid: 25000,
        paymentMethod: "M-Pesa",
        referenceNo: "UK11AA22BB",
        date: "2026-02-01",
        receivedBy: "Bursar",
        isReversed: false,
      },
      {
        id: "REC-REV-02",
        studentId: "STU-TEST-01",
        billId: "FB-UPD-STU-TEST-01-Y2026-T2",
        amountPaid: 10000,
        paymentMethod: "Cash",
        referenceNo: "REV-99",
        date: "2026-02-05",
        receivedBy: "Bursar",
        isReversed: true,
      },
    ];

    const res = reconcileStudentLedgers({ students: [student], feeBills: bills, feeReceipts: receipts });
    assert.equal(res.feeBills[0].paidAmount, 20000);
    assert.equal(res.feeBills[0].balance, 0);
    assert.equal(res.feeBills[0].status, "PAID");

    assert.equal(res.feeBills[1].paidAmount, 5000);
    assert.equal(res.feeBills[1].balance, 20000);
    assert.equal(res.feeBills[1].status, "PARTIAL");

    assert.equal(res.students[0].totalFeesCharged, 45000);
    assert.equal(res.students[0].totalPaid, 25000);
    assert.equal(res.students[0].balance, 20000);
    assert.equal(res.students[0].feeStanding, "Partial");
    assert.equal(res.students[0].isExamDebarred, true);
  });

  it("2. applyPaymentToStudentBillsFIFO and applyWaiverToStudentBillsFIFO distribute sequentially without duplicating across bills", () => {
    const bills: StudentFeeBill[] = [
      {
        id: "B-T1",
        studentId: "S1",
        termId: "Y2026-T1",
        academicYearId: "2026",
        totalBilled: 15000,
        discount: 0,
        paidAmount: 10000,
        balance: 5000,
        status: "PARTIAL",
      },
      {
        id: "B-T2",
        studentId: "S1",
        termId: "Y2026-T2",
        academicYearId: "2026",
        totalBilled: 15000,
        discount: 0,
        paidAmount: 0,
        balance: 15000,
        status: "UNPAID",
      },
    ];

    const payRes = applyPaymentToStudentBillsFIFO(bills, "S1", 12000);
    assert.equal(payRes.primaryBillId, "B-T1");
    assert.equal(payRes.appliedTotal, 12000);
    assert.equal(payRes.excessPrepaid, 0);
    assert.equal(payRes.updatedBills[0].paidAmount, 15000);
    assert.equal(payRes.updatedBills[0].balance, 0);
    assert.equal(payRes.updatedBills[1].paidAmount, 7000);
    assert.equal(payRes.updatedBills[1].balance, 8000);

    const waived = applyWaiverToStudentBillsFIFO(payRes.updatedBills, "S1", 3000, "County Bursary");
    assert.equal(waived[1].discount, 3000);
    assert.equal(waived[1].balance, 5000);
  });

  it("3. Institutional summary never lets Student A's overpayment mask Student B's arrears and excludes reversed receipts", () => {
    const students: Student[] = [
      { id: "S-OVER", admissionNo: "EITC/CG/001/026", fullName: "Student Overpaid", gender: Gender.FEMALE, dateOfBirth: "2002-01-01", classId: "CLS-CNA", streamId: "A", status: StudentStatus.ACTIVE, admissionDate: "2026-01-05" },
      { id: "S-OWE", admissionNo: "EITC/CG/002/026", fullName: "Student Owing", gender: Gender.MALE, dateOfBirth: "2002-01-01", classId: "CLS-CNA", streamId: "A", status: StudentStatus.ACTIVE, admissionDate: "2026-01-05" },
    ];
    const bills: StudentFeeBill[] = [
      { id: "B-OVER", studentId: "S-OVER", termId: "Y2026-T1", totalBilled: 10000, discount: 0, paidAmount: 10000, balance: 0, status: "PAID" },
      { id: "B-OWE", studentId: "S-OWE", termId: "Y2026-T1", totalBilled: 10000, discount: 0, paidAmount: 0, balance: 10000, status: "UNPAID" },
    ];
    const receipts: FeeReceipt[] = [
      { id: "R-1", studentId: "S-OVER", billId: "B-OVER", amountPaid: 25000, paymentMethod: "M-Pesa", referenceNo: "MP1", date: "2026-03-01", receivedBy: "Bursar", isReversed: false },
      { id: "R-2-REV", studentId: "S-OWE", billId: "B-OWE", amountPaid: 10000, paymentMethod: "Cash", referenceNo: "CSH-REV", date: "2026-03-02", receivedBy: "Bursar", isReversed: true },
    ];

    const summary = computeInstitutionalFinanceSummary({ feeBills: bills, feeReceipts: receipts, students });
    assert.equal(summary.totalBilled, 20000);
    assert.equal(summary.pendingFees, 10000, "Student A's overpayment must NOT cancel Student B's KES 10,000 arrears");
    assert.equal(summary.totalPaid, 25000, "Reversed cash receipt must be excluded from totalPaid");
    assert.equal(summary.cashSum, 0, "Reversed cash receipt must not count in Cash payment channel");
    assert.equal(summary.mpesaSum, 25000);
    assert.equal(summary.collectionRate, 50, "Half of billed tuition (10k of 20k) is cleared -> 50%");

    const emptySummary = computeInstitutionalFinanceSummary({ feeBills: [], feeReceipts: [], students: [] });
    assert.equal(emptySummary.mpesaPct, 0);
    assert.equal(emptySummary.bankPct, 0);
    assert.equal(emptySummary.cashPct, 0);
    assert.equal(emptySummary.collectionRate, 0);
  });

  it("4. Zero fabricated charCodeAt marks, mock fallback students, or hardcoded projections remain in views/reports", () => {
    const filesToCheck = [
      "src/components/DashboardView.tsx",
      "src/components/KenyanFinanceView.tsx",
      "src/components/AcademicReportsSuite.tsx",
      "src/components/TranscriptStandalonePage.tsx",
      "src/components/ModuleViewsController.tsx",
      "src/lib/generateTranscriptPDF.ts",
    ];
    for (const relPath of filesToCheck) {
      const content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
      assert.ok(!content.includes("S-MOCK-3021"), `${relPath} must not contain S-MOCK-3021`);
      assert.ok(!content.includes("MOCK STUDENT 3021"), `${relPath} must not contain MOCK STUDENT 3021`);
      assert.ok(!content.includes("M-SYN-"), `${relPath} must not synthesize M-SYN-* fake marks`);
      assert.ok(!content.includes("mock-mark-"), `${relPath} must not synthesize mock-mark-* fake marks`);
      assert.ok(!content.includes("pseudoMark"), `${relPath} must not contain pseudoMark`);
    }

    const reportsSrc = fs.readFileSync(path.join(rootDir, "src/components/AcademicReportsSuite.tsx"), "utf8");
    assert.ok(!reportsSrc.includes("totalBilledAcademic * 1.05"), "Reports must use real stored term bills, not * 1.05 projections");
    assert.ok(!reportsSrc.includes("feePayable = 45000"), "CSV arrears export must use real student fee bills");

    const dashSrc = fs.readFileSync(path.join(rootDir, "src/components/DashboardView.tsx"), "utf8");
    assert.ok(!dashSrc.includes("const salt = (student.fullName.charCodeAt(0)"), "Dashboard rankings must not invent exam scores");
    assert.ok(!dashSrc.includes(": 96;"), "Teacher dashboard must not hardcode 96% attendance fallback");

    // Verify helper signatures remain wired
    assert.equal(typeof DataConsistencyService.enforceGlobalConsistency, "function");
    assert.equal(typeof DataPoolingService.poolFeePaymentReceipt, "function");
    assert.equal(typeof getStudentNetBalance, "function");
  });
});
