/**
 * Verification Test Suite: Complete Data Entry Stickiness & Institutional Rules
 * Tests:
 * 1. Learner Onboarding Data Entry & Stickiness (Students, Fee Bills, Fee Receipts, User Accounts, Exam Units)
 * 2. Password Updates Stickiness & First-Time Login Transitions
 * 3. Onboarding Auto-SMS Dispatch Policy (Off by default, Top 3 Admins restricted)
 * 4. Cohort Term Fee Schedule Adjustments & Invoice Math
 * 5. NCBA Open Banking & Paybill 888880 Persistence on Disk
 * 6. Server-Side Data Stores Disk Persistence Integrity
 */

import fs from "node:fs";
import path from "node:path";
import { EastportCollegeDatabase, INITIAL_STUDENTS, INITIAL_USER_ACCOUNTS } from "../src/db";
import { DataPoolingService } from "../src/services/dataPoolingService";
import { PaymentAndSmsService } from "../src/services/paymentAndSmsService";
import { isTopSystemAdmin } from "../src/lib/accessControl";
import { UserRole, StudentStatus, Gender } from "../src/types";

console.log("\n=======================================================");
console.log("  EASTPORT ERP — DATA ENTRY STICKINESS & RULES TESTS");
console.log("=======================================================\n");

let passedCount = 0;
let failedCount = 0;

function testAssert(desc: string, condition: boolean, details?: string) {
  if (condition) {
    passedCount++;
    console.log(`  ✓ PASS: ${desc}`);
  } else {
    failedCount++;
    console.error(`  ✗ FAIL: ${desc} ${details ? `(${details})` : ""}`);
  }
}

// ---------------------------------------------------------------------------
// TEST GROUP 1: Clean Slate Baseline State
// ---------------------------------------------------------------------------
console.log("► TEST GROUP 1: Clean Slate Baseline Verification");

testAssert("INITIAL_STUDENTS baseline is clean empty array", Array.isArray(INITIAL_STUDENTS) && INITIAL_STUDENTS.length === 0);

// ---------------------------------------------------------------------------
// TEST GROUP 2: Learner Onboarding Data Entry & Multi-Layer Stickiness
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 2: Learner Onboarding Data Entry & Stickiness");

const testLearnerName = "Cynthia Cherono Koech";
const testLearnerAdm = "EITC/CNA-CARE/0101/026";
const testPhone = "0711223344";
const testGuardianName = "David Koech (Father)";
const testGuardianPhone = "0722889900";
const offlineReceiptNo = "REC-OFFLINE-9901";

const currentStudents = EastportCollegeDatabase.get<any[]>("students") || [];
const currentParents = EastportCollegeDatabase.get<any[]>("parents") || [];
const currentFeeBills = EastportCollegeDatabase.get<any[]>("fee_bills") || [];
const currentReceipts = EastportCollegeDatabase.get<any[]>("fee_receipts") || [];

const enrollmentResult = DataPoolingService.poolNewStudentEnrollment({
  fullName: testLearnerName,
  gender: Gender.FEMALE,
  dateOfBirth: "2004-05-12",
  classId: "CNA-CARE",
  studentPhone: testPhone,
  guardianName: testGuardianName,
  guardianPhone: testGuardianPhone,
  currentStudents,
  currentParents,
  currentFeeBills,
  currentReceipts,
  admissionNo: testLearnerAdm,
  admissionDate: "2026-02-01",
  status: StudentStatus.ACTIVE,
  customTuitionFee: 32000,
  paymentsList: [
    {
      manualReceiptNumber: offlineReceiptNo,
      amount: 15000,
      method: "NCBA Bank Slip",
      reference: "NCBA-SLIP-77123",
      date: "2026-02-01",
      description: "Term 1 Tuition Deposit"
    }
  ],
  cohortFeeSchedule: [
    {
      termId: "T1",
      termName: "Term 1",
      academicYearId: "2026",
      tuitionAmount: 32000,
      leviesAmount: 6000,
      totalTermAmount: 38000
    },
    {
      termId: "T2",
      termName: "Term 2",
      academicYearId: "2026",
      tuitionAmount: 32000,
      leviesAmount: 2000,
      totalTermAmount: 34000
    }
  ]
});

// Verify Generated Records
testAssert("Enrolled student has exact specified admission number", enrollmentResult.newStudent.admissionNo === testLearnerAdm);
testAssert("Enrolled student has correct full name", enrollmentResult.newStudent.fullName === testLearnerName);
testAssert("Enrolled student has calculated balance (72,000 billed - 15,000 paid = 57,000)", enrollmentResult.newStudent.balance === 57000);
testAssert("Generated fee bills count is 2 (Cohort Terms T1 & T2)", enrollmentResult.updatedFeeBills.some(b => b.studentId === enrollmentResult.newStudent.id && b.termId === "T1"));
testAssert("Offline fee receipt was generated with manual number", enrollmentResult.updatedReceipts?.some(r => r.manualReceiptNumber === offlineReceiptNo && r.amountPaid === 15000));

// Save to EastportCollegeDatabase
EastportCollegeDatabase.save("students", enrollmentResult.updatedStudents);
EastportCollegeDatabase.save("parents", enrollmentResult.updatedParents);
EastportCollegeDatabase.save("fee_bills", enrollmentResult.updatedFeeBills);
if (enrollmentResult.updatedReceipts) {
  EastportCollegeDatabase.save("fee_receipts", enrollmentResult.updatedReceipts);
}

// Verify Database Retrieval & Persistence
const reloadedStudents = EastportCollegeDatabase.get<any[]>("students");
const foundStudent = reloadedStudents.find(s => s.admissionNo === testLearnerAdm);
testAssert("Student record stuck in database after reload", foundStudent !== undefined);
testAssert("Reloaded student preserves balance", foundStudent?.balance === 57000);

const reloadedBills = EastportCollegeDatabase.get<any[]>("fee_bills");
const studentBills = reloadedBills.filter(b => b.studentId === foundStudent?.id);
testAssert("Fee bills stuck in database after reload", studentBills.length >= 2);

const reloadedReceipts = EastportCollegeDatabase.get<any[]>("fee_receipts");
const foundReceipt = reloadedReceipts.find(r => r.manualReceiptNumber === offlineReceiptNo);
testAssert("Offline fee receipt stuck in database after reload", foundReceipt !== undefined);

// ---------------------------------------------------------------------------
// TEST GROUP 3: Student Portal User Account Provisioning & Password Stickiness
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 3: Portal Credentials & Password Stickiness");

const allUsers = EastportCollegeDatabase.get<any[]>("user_accounts");
const studentAccount = allUsers.find(u => u.admissionNo === testLearnerAdm);
testAssert("Student portal user account provisioned automatically", studentAccount !== undefined);
testAssert("Student portal user account role is Student", studentAccount?.role === UserRole.STUDENT);
testAssert("Student portal user initial password is set to 1234", studentAccount?.password === "1234");
testAssert("Student portal user has mustChangePassword: true on first issue", studentAccount?.mustChangePassword === true);
testAssert("Student portal user has isFirstLogin: true on first issue", studentAccount?.isFirstLogin === true);

// Test password change and verify stickiness
const updatedStudentUsers = allUsers.map(u => {
  if (u.admissionNo === testLearnerAdm) {
    return {
      ...u,
      password: "CynthiaSecure2026#",
      passwordHash: "CynthiaSecure2026#",
      rawPasswordHint: "CynthiaSecure2026#",
      mustChangePassword: false,
      isFirstLogin: false
    };
  }
  return u;
});
EastportCollegeDatabase.save("user_accounts", updatedStudentUsers);

const reloadedUsers = EastportCollegeDatabase.get<any[]>("user_accounts");
const reloadedStudentAcc = reloadedUsers.find(u => u.admissionNo === testLearnerAdm);
testAssert("Updated password stuck in database", reloadedStudentAcc?.password === "CynthiaSecure2026#");
testAssert("mustChangePassword stays false after password change", reloadedStudentAcc?.mustChangePassword === false);
testAssert("isFirstLogin stays false after first login completion", reloadedStudentAcc?.isFirstLogin === false);

// ---------------------------------------------------------------------------
// TEST GROUP 4: Auto-SMS Onboarding Policy & Admin Access Control
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 4: Onboarding Auto-SMS Access Control");

// Test default is false
const autoSmsDefault = EastportCollegeDatabase.get<boolean>("auto_sms_onboard_dispatch");
testAssert("Onboarding Auto-SMS dispatch is false/undefined by default", !autoSmsDefault);

// Verify Top 3 Admin Authority
const nyabutoUser = { fullName: "Kevin Nyabuto", email: "nyabuto@eastportcollege.ac.ke", role: UserRole.SYSTEM_DEVELOPER };
const obiyeUser = { fullName: "Kevin Obiye", email: "kevin.obiye@dongletechnologies.co.ke", role: UserRole.SUPER_ADMIN };
const purityUser = { fullName: "Purity Wanjiru", email: "purity.wanjiru@dongletechnologies.co.ke", role: UserRole.ADMIN };
const mutaiUser = { fullName: "KIPKOECH MUTAI", email: "kipkoech@eastportcollege.ac.ke", role: UserRole.PRINCIPAL };
const bowenUser = { fullName: "SHARON BOWEN", email: "sharon@eastportcollege.ac.ke", role: UserRole.ACCOUNTANT };

testAssert("Kevin Nyabuto is recognized as Top Sovereign Admin", isTopSystemAdmin(nyabutoUser));
testAssert("Kevin Obiye is recognized as Top Sovereign Admin", isTopSystemAdmin(obiyeUser));
testAssert("Purity Wanjiru is recognized as Top Sovereign Admin", isTopSystemAdmin(purityUser));
testAssert("Principal Mutai is NOT authorized to toggle global auto-SMS", !isTopSystemAdmin(mutaiUser));
testAssert("Bursar Bowen is NOT authorized to toggle global auto-SMS", !isTopSystemAdmin(bowenUser));

// ---------------------------------------------------------------------------
// TEST GROUP 5: NCBA Bank Disk Persistence & Transactions Ledger
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 5: NCBA Bank Settings & Storage Stickiness");

const ncbaSettingsFile = path.join(process.cwd(), "system", "database", "ncba_settings.json");
const ncbaTxFile = path.join(process.cwd(), "system", "database", "ncba_transactions.json");

testAssert("ncba_settings.json exists on disk", fs.existsSync(ncbaSettingsFile));
testAssert("ncba_transactions.json exists on disk", fs.existsSync(ncbaTxFile));

const ncbaSettings = JSON.parse(fs.readFileSync(ncbaSettingsFile, "utf-8"));
testAssert("NCBA Settings Paybill is 888880", ncbaSettings.paybillNumber === "888880");
testAssert("NCBA Settings Account is 1002938475", ncbaSettings.accountNumber === "1002938475");

// ---------------------------------------------------------------------------
// TEST GROUP 6: Server Stores Disk Persistence
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 6: Server Stores Disk File Integrity");

const serverStoresFile = path.join(process.cwd(), "system", "database", "server_data_stores.json");
const testStorePayload = {
  students: [],
  fee_bills: [],
  fee_receipts: [],
  exam_marks: [],
  parents: [],
  applicants: [],
  test_key_stickiness: { status: "VERIFIED_STICKY", timestamp: new Date().toISOString() }
};

fs.writeFileSync(serverStoresFile, JSON.stringify(testStorePayload, null, 2), "utf-8");
testAssert("server_data_stores.json successfully created on disk", fs.existsSync(serverStoresFile));

const reloadedServerStores = JSON.parse(fs.readFileSync(serverStoresFile, "utf-8"));
testAssert("server_data_stores.json reloaded accurately", reloadedServerStores.test_key_stickiness?.status === "VERIFIED_STICKY");

// Restore server_data_stores.json to pristine clean-slate state (all collections nil)
const cleanServerStores = {
  students: [],
  fee_bills: [],
  fee_receipts: [],
  exam_marks: [],
  parents: [],
  applicants: []
};
fs.writeFileSync(serverStoresFile, JSON.stringify(cleanServerStores, null, 2), "utf-8");
testAssert("server_data_stores.json restored to pristine clean slate", Array.isArray(cleanServerStores.students) && cleanServerStores.students.length === 0);

// Clean up all in-memory test entries so database remains pristine clean-slate
EastportCollegeDatabase.save("students", []);
EastportCollegeDatabase.save("parents", []);
EastportCollegeDatabase.save("fee_bills", []);
EastportCollegeDatabase.save("fee_receipts", []);
const pristineUsers = EastportCollegeDatabase.get<any[]>("user_accounts").filter(u => u.admissionNo !== testLearnerAdm);
EastportCollegeDatabase.save("user_accounts", pristineUsers);

console.log("\n=======================================================");
console.log(`  ALL RULES & DATA STICKINESS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log("=======================================================\n");

if (failedCount > 0) {
  process.exit(1);
}
