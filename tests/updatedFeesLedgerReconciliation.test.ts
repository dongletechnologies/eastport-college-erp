import { describe, it } from "node:test";
import assert from "node:assert";
import { reconcileUpdatedFeesLedger } from "../src/utils/reconcileUpdatedFeesLedger";
import {
  FIXED_ADMISSION_NUMBERS,
  GRADUATION_2026_FEE_TXNS,
  UPDATED_LEDGER_ENROLLMENTS,
  UPDATED_LEDGER_VERSION,
  UPDATED_STUDENT_ADDITIONS,
} from "../src/data/updatedFeesLedgerData";
import { FeeReceipt, Student, StudentFeeBill } from "../src/types";

describe("Updated Fees Excel Ledger Reconciliation (17th Nov 2026)", () => {
  const sampleStudents: Student[] = [
    {
      id: "STU-CNA-0001",
      fullName: "PHILLIS CHEPKOECH",
      admissionNo: "EITC/CG/001/025",
      courseName: "Caregiving / Certified Nurse Assistant (CNA)",
      classId: "CLS-CNA",
      academicYear: "2025",
      intake: "Jan 2025",
      status: "Active",
      balance: 61000,
    } as any,
    {
      id: "S-0041",
      fullName: "Phylis Rono Chepkoech",
      admissionNo: "EITC/CNA/041/025",
      courseName: "Certificate in Nurse Assistant & Caregiver",
      classId: "CLS-CNA",
      academicYear: "2025",
      intake: "Jan 2025",
      status: "Graduated",
      balance: 30000,
    } as any,
    {
      id: "STU-HLTH-0140",
      fullName: "RODNEY KIPRONO",
      admissionNo: "EITC/CPTT/049/025",
      courseName: "Certificate in Perioperative Theatre Technology",
      classId: "CLS-CPTT",
      academicYear: "2026",
      intake: "Jan 2025",
      status: "Active",
      balance: 30000,
    } as any,
    {
      id: "STU-HLTH-0144",
      fullName: "LINET CHERONO",
      admissionNo: "EITC/DPTT/113/025",
      courseName: "Diploma in Perioperative Theatre Technology",
      classId: "CLS-DPTT",
      academicYear: "2026",
      intake: "Jan 2025",
      status: "Active",
      balance: 0,
    } as any,
    {
      id: "STU-HLTH-0156",
      fullName: "BRIAN NYAKUNDI ONDIEK",
      admissionNo: "EITC/DHSS/065/025",
      courseName: "Diploma in Health Services Support",
      classId: "CLS-HSS",
      academicYear: "2026",
      intake: "Jan 2025",
      status: "Active",
      balance: 34500,
    } as any,
    {
      id: "S-0503",
      fullName: "Alex Kaleli",
      admissionNo: "EITC/AEI/503/026",
      courseName: "Artisan in Electrical Installation",
      classId: "CLS-ELEC",
      academicYear: "2026",
      intake: "Sept 2026",
      status: "Active",
      balance: 1500,
    } as any,
  ];

  const sampleCorruptBills: StudentFeeBill[] = [
    {
      id: "BILL-S-0214",
      studentId: "S-0214",
      termId: "Y2025-T1",
      totalBilled: 100035000,
      paidAmount: 100035000,
      balance: 0,
      status: "PAID",
    },
    {
      id: "BILL-S-0168",
      studentId: "S-0168",
      termId: "Y2025-T1",
      totalBilled: 1000500,
      paidAmount: 0,
      balance: 1000500,
      status: "UNPAID",
    },
    {
      id: "BILL-S-0041",
      studentId: "S-0041",
      termId: "Y2025-T1",
      totalBilled: 30000,
      paidAmount: 0,
      balance: 30000,
      status: "UNPAID",
    },
    {
      id: "FB-STU-CNA-0001-T1",
      studentId: "STU-CNA-0001",
      termId: "Y2025-T1",
      totalBilled: 61000,
      paidAmount: 0,
      balance: 61000,
      status: "UNPAID",
    },
    {
      id: "BILL-S-0503",
      studentId: "S-0503",
      termId: "Y2026-T3",
      totalBilled: 1500,
      paidAmount: 0,
      balance: 1500,
      status: "UNPAID",
    },
  ];

  const sampleLegacyReceipts: FeeReceipt[] = [
    {
      id: "EITC/26/459714",
      studentId: "S-001",
      billId: "FB-001",
      amountPaid: 1000,
      paymentMethod: "Cash",
      referenceNo: "EXCEL-REF-CNA -80",
      date: "2025-01-15",
      receivedBy: "Sharon Bowen (College Bursar)",
      payerName: "PHILLIS CHEPKOECH",
      paymentReason: "Admission & Registration",
    },
    {
      id: "EITC/26/459715",
      studentId: "S-001",
      billId: "FB-001",
      amountPaid: 61000,
      paymentMethod: "Bank Transfer",
      referenceNo: "EXCEL-REF-CNA -81",
      date: "2025-01-15",
      receivedBy: "Sharon Bowen (College Bursar)",
      payerName: "PHILLIS CHEPKOECH",
      paymentReason: "Tuition Fee",
    },
    {
      id: "EITC/26/460099",
      studentId: "S-001",
      billId: "FB-001",
      amountPaid: 15000,
      paymentMethod: "M-Pesa",
      referenceNo: "EXCEL-REF-CDAC-465",
      date: "2025-07-01",
      receivedBy: "Sharon Bowen (College Bursar)",
      payerName: "PHILLIS CHEPKOECH",
      paymentReason: "CDACC Examination Fee",
    },
  ];

  it("1. Retires 100M/1M orphan typo bills and reconciles accurate term balances, Graduation 2026 deposits, and preserved exam receipts", () => {
    const result = reconcileUpdatedFeesLedger({
      students: sampleStudents,
      feeBills: sampleCorruptBills,
      feeReceipts: sampleLegacyReceipts,
      currentVersion: null,
    });

    assert.strictEqual(result.stats.changed, true);
    assert.strictEqual(result.version, UPDATED_LEDGER_VERSION);

    // 100M and 1M typo bills + duplicate twin BILL-S-0041 are gone
    assert.strictEqual(result.feeBills.some((b) => b.id === "BILL-S-0214"), false);
    assert.strictEqual(result.feeBills.some((b) => b.id === "BILL-S-0168"), false);
    assert.strictEqual(result.feeBills.some((b) => b.id === "BILL-S-0041"), false);
    assert.strictEqual(result.feeBills.some((b) => (b.totalBilled || 0) > 200000), false);

    // Phillis Chepkoech: Tuition 61k paid + Exam 15k preserved & offset + Grad 5k (UJEJMA4CJC)
    const phillisBills = result.feeBills.filter((b) => b.studentId === "STU-CNA-0001");
    assert.strictEqual(phillisBills.length, 3); // Y2025-T1, Y2026-GRAD, Y2025-EXAM
    const phillisTuition = phillisBills.find((b) => b.termId === "Y2025-T1");
    assert.strictEqual(phillisTuition?.totalBilled, 61000);
    assert.strictEqual(phillisTuition?.paidAmount, 61000);
    assert.strictEqual(phillisTuition?.balance, 0);
    assert.strictEqual(phillisTuition?.status, "PAID");

    const phillisGradRcp = result.feeReceipts.find(
      (r) => r.studentId === "STU-CNA-0001" && r.referenceNo === "UJEJMA4CJC"
    );
    assert.ok(phillisGradRcp, "Expected NCBA UJEJMA4CJC graduation receipt for Phillis Chepkoech");
    assert.strictEqual(phillisGradRcp.amountPaid, 5000);

    // Preserved CDACC Exam receipt is re-linked to STU-CNA-0001 instead of S-001
    const phillisExamRcp = result.feeReceipts.find((r) => r.referenceNo === "EXCEL-REF-CDAC-465");
    assert.strictEqual(phillisExamRcp?.studentId, "STU-CNA-0001");

    // Legacy twin S-0041 reflects canonical balance 0 without owning duplicate bills
    const phillisTwin = result.students.find((s) => s.id === "S-0041");
    assert.strictEqual(phillisTwin?.balance, 0);
    assert.strictEqual((phillisTwin as any)?.canonicalBillingStudentId, "STU-CNA-0001");

    // Rodney Kiprono: 3 terms (30k each = 90k), 60k paid FIFO -> T1 PAID, T2 PAID, T3 30k UNPAID + 5k Grad
    const rodneyBills = result.feeBills.filter((b) => b.studentId === "STU-HLTH-0140");
    const rodneyT1 = rodneyBills.find((b) => b.termId === "Y2026-T1");
    const rodneyT2 = rodneyBills.find((b) => b.termId === "Y2026-T2");
    const rodneyT3 = rodneyBills.find((b) => b.termId === "Y2026-T3");
    assert.strictEqual(rodneyT1?.balance, 0);
    assert.strictEqual(rodneyT2?.balance, 0);
    assert.strictEqual(rodneyT3?.balance, 30000);

    // Linet Cherono: -48,500 opening credit + 90,000 tuition - 129,000 paid -> 0 bal & 87,500 overpaymentCredit
    const linetBills = result.feeBills.filter((b) => b.studentId === "STU-HLTH-0144");
    assert.strictEqual(linetBills.every((b) => b.balance === 0 && b.status === "PAID"), true);
    const linetCreditSum = linetBills.reduce((s, b: any) => s + (Number(b.overpaymentCredit) || 0), 0);
    assert.strictEqual(linetCreditSum, 87500);

    // Brian Nyakundi Ondiek: T1 34,500 + T2 22,000 + T3 22,000 = 78,500; paid 56,500 FIFO -> 22,000 balance
    const brianBills = result.feeBills.filter((b) => b.studentId === "STU-HLTH-0156");
    assert.strictEqual(brianBills.find((b) => b.termId === "Y2026-T1")?.balance, 0);
    assert.strictEqual(brianBills.find((b) => b.termId === "Y2026-T2")?.balance, 0);
    assert.strictEqual(brianBills.find((b) => b.termId === "Y2026-T3")?.balance, 22000);

    // Alex Kaleli (S-0503) repaired from inverted 1500/0 -> 17,500 billed / 1,500 paid / 16,000 bal
    const alexBill = result.feeBills.find((b) => b.studentId === "S-0503");
    assert.strictEqual(alexBill?.totalBilled, 17500);
    assert.strictEqual(alexBill?.paidAmount, 1500);
    assert.strictEqual(alexBill?.balance, 16000);
    assert.strictEqual(alexBill?.status, "PARTIAL");

    // Newly added CNA Jan 2027 & PTT Sept 2026 students present with unique canonical admission numbers
    assert.ok(result.students.find((s) => s.id === "STU-HLTH-0174" && s.admissionNo === "EITC/DPTT/310/26"));
    assert.ok(result.students.find((s) => s.id === "STU-CNA-0140" && s.admissionNo === "EITC/CG/001/027"));
    assert.ok(result.students.find((s) => s.id === "STU-CNA-0126" && s.admissionNo === "EITC/CG/299/026"));
    assert.ok(result.students.find((s) => s.id === "STU-BUS-SEC007" && s.admissionNo === "EITC/CSEC/627/026"));
    assert.ok(result.students.find((s) => s.id === "STU-PROF-CPA003" && s.admissionNo === "EITC/CPA/628/026"));
    assert.ok(result.students.find((s) => s.id === "STU-PROF-CPA002" && s.admissionNo === "EITC/CPA/629/026"));
    assert.ok(result.students.find((s) => s.id === "STU-LANG-GER005" && s.admissionNo === "EITC/GML/631/026"));

    // Zero missing or colliding admission numbers across distinct canonical student enrollments
    const seenAdms = new Map<string, string>();
    for (const enr of UPDATED_LEDGER_ENROLLMENTS) {
      assert.ok(
        enr.admissionNo && /\d+\/\d+$/.test(enr.admissionNo.trim()),
        `Expected complete admission number for ${enr.studentId} (${enr.studentName}), got ${enr.admissionNo}`
      );
      const norm = enr.admissionNo.toUpperCase().replace(/\s+/g, "").replace(/\/0(\d\d)$/, "/$1");
      const prevSid = seenAdms.get(norm);
      assert.ok(!prevSid || prevSid === enr.studentId, `Duplicate admissionNo ${enr.admissionNo} on ${prevSid} and ${enr.studentId}`);
      seenAdms.set(norm, enr.studentId);
    }
    assert.ok(Object.keys(FIXED_ADMISSION_NUMBERS).length >= 10);
    assert.ok(UPDATED_STUDENT_ADDITIONS.every((a) => /\d+\/\d+$/.test(a.admissionNo)));

    // All 59 Graduation 2026 receipts totaling KES 292,000 present
    const gradReceipts = result.feeReceipts.filter((r) => r.id.startsWith("GRAD-RCP-2026-"));
    assert.strictEqual(gradReceipts.length, GRADUATION_2026_FEE_TXNS.length);
    assert.strictEqual(gradReceipts.reduce((s, r) => s + r.amountPaid, 0), 292000);
  });

  it("2. Is idempotent on repeated execution and preserves post-Excel live Daraja receipts", () => {
    const first = reconcileUpdatedFeesLedger({
      students: sampleStudents,
      feeBills: sampleCorruptBills,
      feeReceipts: sampleLegacyReceipts,
      currentVersion: null,
    });

    // Repeat with version matched -> no-op
    const second = reconcileUpdatedFeesLedger({
      students: first.students,
      feeBills: first.feeBills,
      feeReceipts: first.feeReceipts,
      currentVersion: first.version,
    });
    assert.strictEqual(second.stats.changed, false);

    // Simulate a genuine live post-Excel M-Pesa payment for Rodney Kiprono (KES 10,000)
    const liveReceipt: FeeReceipt = {
      id: "RCP-2026-9901",
      receiptNumber: "EITC/26/9901",
      studentId: "STU-HLTH-0140",
      billId: "FB-UPD-STU-HLTH-0140-Y2026-T3",
      amountPaid: 10000,
      paymentMethod: "M-Pesa",
      referenceNo: "ULZ99LIVE1",
      date: "2026-12-20",
      receivedBy: "M-Pesa Daraja C2B",
      payerName: "RODNEY KIPRONO",
      paymentReason: "Tuition Fee",
    };

    const withLive = reconcileUpdatedFeesLedger({
      students: first.students,
      feeBills: first.feeBills,
      feeReceipts: [...first.feeReceipts, liveReceipt],
      currentVersion: first.version,
      force: true,
    });

    const preservedLive = withLive.feeReceipts.find((r) => r.referenceNo === "ULZ99LIVE1");
    assert.ok(preservedLive, "Post-Excel live M-Pesa receipt must be preserved");
    const rodneyT3After = withLive.feeBills.find(
      (b) => b.studentId === "STU-HLTH-0140" && b.termId === "Y2026-T3"
    );
    assert.strictEqual(rodneyT3After?.paidAmount, 10000);
    assert.strictEqual(rodneyT3After?.balance, 20000);
    assert.strictEqual(rodneyT3After?.status, "PARTIAL");
  });
});
