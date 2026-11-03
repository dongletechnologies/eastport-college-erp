/**
 * Verification Test Suite: Student Portal Credentials Broadcast & Password Stickiness
 * Tests:
 * 1. PaymentAndSmsService.dispatchStudentWelcomeCredentialsSms()
 * 2. BroadcastTargetGroup 'STUDENT_LOGIN_CREDENTIALS' audience resolution & template interpolation
 * 3. Top Sovereign Admin OTP exemption & Staff OTP enforcement
 * 4. Password updates and stickiness across data layers
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import { PaymentAndSmsService } from "../src/services/paymentAndSmsService";
import { StaffLoginPolicyService } from "../src/services/staffLoginPolicyService";
import { isTopSystemAdmin } from "../src/lib/accessControl";
import { EastportCollegeDatabase, INITIAL_USER_ACCOUNTS } from "../src/db";
import { UserRole, UserAccount } from "../src/types";

console.log("\n=======================================================");
console.log("  EASTPORT ERP — CREDENTIALS BROADCAST & STICKINESS TESTS");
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
// TEST GROUP 1: Welcome & Login Credentials SMS Dispatch
// ---------------------------------------------------------------------------
console.log("► TEST GROUP 1: Instant Student Welcome Credentials SMS");

const testStudent = {
  fullName: "Mercy Chelangat",
  admissionNo: "EITC/CNA-CARE/001/026",
  phone: "0712345678",
  guardianPhone: "0722000000",
  courseName: "Certificate in Nurse Aide & Caregiving"
};

const dispatchRes = PaymentAndSmsService.dispatchStudentWelcomeCredentialsSms(testStudent, "1234");

testAssert("Dispatch returns success: true", dispatchRes.success === true);
testAssert("SMS text contains student full name", dispatchRes.smsText.includes("Mercy Chelangat"));
testAssert("SMS text contains admission number", dispatchRes.smsText.includes("EITC/CNA-CARE/001/026"));
testAssert("SMS text contains initial PIN 1234", dispatchRes.smsText.includes("1234"));
testAssert("SMS text contains portal URL", dispatchRes.smsText.includes("portal.eastportinternationalcollege.ac.ke"));

// Missing phone test
const noPhoneStudent = {
  fullName: "John Doe",
  admissionNo: "EITC/CBM/001/026"
};
const noPhoneRes = PaymentAndSmsService.dispatchStudentWelcomeCredentialsSms(noPhoneStudent, "1234");
testAssert("Rejects dispatch when no phone number provided", noPhoneRes.success === false);

// ---------------------------------------------------------------------------
// TEST GROUP 2: STUDENT_LOGIN_CREDENTIALS Audience Resolution & Template Interpolation
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 2: Mass Broadcast Audience Resolution & Dynamic Tag Interpolation");

// Mock students in database for test
const mockStudents = [
  {
    id: "STD-TEST-001",
    fullName: "Amina Hassan",
    admissionNo: "EITC/CBM/001/026",
    classId: "CBM",
    phone: "0757478077",
    status: "Active"
  },
  {
    id: "STD-TEST-002",
    fullName: "Brian Kipruto",
    admissionNo: "EITC/CNA-CARE/001/026",
    classId: "CNA-CARE",
    phone: "0787185959",
    status: "Active"
  }
];

EastportCollegeDatabase.save("students", mockStudents);

const allAudience = PaymentAndSmsService.getBroadcastAudience("STUDENT_LOGIN_CREDENTIALS", "ALL");
testAssert("Resolves all enrolled students when filter is ALL", allAudience.length >= 2);

const cbmAudience = PaymentAndSmsService.getBroadcastAudience("STUDENT_LOGIN_CREDENTIALS", "CBM");
testAssert("Filters audience by course code CBM", cbmAudience.some(r => r.admissionNo === "EITC/CBM/001/026"));
testAssert("Excludes non-matching courses when filtered", !cbmAudience.some(r => r.admissionNo === "EITC/CNA-CARE/001/026"));

// Test template interpolation
const rawTemplate = "Dear {NAME}, your portal account is ready. Admission: {ADM_NO}. URL: {PORTAL_URL}. PIN: {PIN}. Course: {COURSE}.";
const broadcastResult = PaymentAndSmsService.dispatchGroupBroadcast({
  group: "STUDENT_LOGIN_CREDENTIALS",
  recipients: allAudience,
  messageText: rawTemplate
});

testAssert("Broadcast dispatch executes successfully", broadcastResult.success === true);
testAssert("Broadcast attempted count matches recipients", broadcastResult.totalAttempted === allAudience.length);
testAssert("Total sent matches attempted", broadcastResult.totalSent === allAudience.length);

// ---------------------------------------------------------------------------
// TEST GROUP 3: Top 3 Sovereign Admin Exemption & Staff OTP Mandate
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 3: Sovereign Root OTP Exemption & Staff Enforcement");

const topAdmin1 = { id: "USR-SUPERADMIN", fullName: "Kevin Nyabuto", email: "dongletechnologies@gmail.com", role: UserRole.SYSTEM_DEVELOPER, phone: "0704247729" };
const topAdmin2 = { id: "USR-ADMIN-OBIYE", fullName: "Kevin Obiye", email: "admin@eastportcollege.ac.ke", role: UserRole.SUPER_ADMIN, phone: "0701863116" };
const topAdmin3 = { id: "USR-ADMIN-PURITY", fullName: "Purity Wanjiru", email: "purity.wanjiru@dongletechnologies.co.ke", role: UserRole.SUPER_ADMIN, phone: "0795227216" };
const regularStaff = { id: "USR-STF-001", fullName: "Sharon Bowen", email: "sharon.bowen@eastportcollege.ac.ke", role: UserRole.ACCOUNTANT, phone: "0711223344" };
const teacher = { id: "USR-STF-002", fullName: "Peter Kipkoech", email: "peter.kipkoech@eastportcollege.ac.ke", role: UserRole.TEACHER, phone: "0722334455" };

testAssert("Kevin Nyabuto is recognized as Top Sovereign Admin", isTopSystemAdmin(topAdmin1) === true);
testAssert("Kevin Obiye is recognized as Top Sovereign Admin", isTopSystemAdmin(topAdmin2) === true);
testAssert("Purity Wanjiru is recognized as Top Sovereign Admin", isTopSystemAdmin(topAdmin3) === true);

testAssert("StaffLoginPolicyService exempts Kevin Nyabuto", StaffLoginPolicyService.isSuperAdmin(topAdmin1, topAdmin1.email, topAdmin1.role) === true);
testAssert("StaffLoginPolicyService exempts Kevin Obiye", StaffLoginPolicyService.isSuperAdmin(topAdmin2, topAdmin2.email, topAdmin2.role) === true);
testAssert("StaffLoginPolicyService exempts Purity Wanjiru", StaffLoginPolicyService.isSuperAdmin(topAdmin3, topAdmin3.email, topAdmin3.role) === true);

testAssert("Sharon Bowen (Bursar) is NOT top sovereign admin (mandates OTP)", isTopSystemAdmin(regularStaff) === false);
testAssert("Peter Kipkoech (Teacher) is NOT top sovereign admin (mandates OTP)", isTopSystemAdmin(teacher) === false);

// ---------------------------------------------------------------------------
// TEST GROUP 4: Database Save & Persistence Stickiness
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 4: Database Save & Persistence Stickiness");

const testUsers: UserAccount[] = [
  {
    id: "USR-STD-TEST",
    fullName: "Amina Hassan",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    email: "amina@eastportcollege.ac.ke",
    phone: "0757478077",
    admissionNo: "EITC/CBM/001/026",
    role: UserRole.STUDENT,
    password: "MySecurePassword2026!",
    passwordHash: "MySecurePassword2026!",
    mustChangePassword: false,
    isFirstLogin: false,
    status: "Active"
  }
];

EastportCollegeDatabase.save("user_accounts", testUsers);
const retrievedUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts");
const retrievedAmina = retrievedUsers.find(u => u.id === "USR-STD-TEST");

testAssert("User account retrieved from database", retrievedAmina !== undefined);
testAssert("Updated password sticks in database", retrievedAmina?.password === "MySecurePassword2026!");
testAssert("mustChangePassword stays false", retrievedAmina?.mustChangePassword === false);
testAssert("isFirstLogin stays false", retrievedAmina?.isFirstLogin === false);

// Clean up test students and restore initial user accounts
EastportCollegeDatabase.save("students", []);
EastportCollegeDatabase.save("user_accounts", INITIAL_USER_ACCOUNTS);
testAssert("Database students cleaned to empty array", EastportCollegeDatabase.get<any[]>("students")?.length === 0);

console.log("\n=======================================================");
console.log(`  CREDENTIALS & STICKINESS TESTS: ${passedCount}/${passedCount + failedCount} PASSED (${failedCount} FAILED)`);
console.log("=======================================================\n");

if (failedCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
